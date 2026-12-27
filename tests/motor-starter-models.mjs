import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push("Motor-starter JavaScript error: " + error.message));

  let response = await page.goto(base + "/soft-starters-three-phase-motors.html", { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) throw new Error("Soft-starter lesson did not load");

  const initial = await page.locator("#ss-result").innerText();
  if (!initial.includes("54.0 A") || !initial.includes("36.0 N·m")) failures.push("Soft-starter default worked estimate is incorrect");
  await page.locator("#ss-v").fill("80");
  const at80 = await page.locator("#ss-result").innerText();
  if (!at80.includes("72.0 A") || !at80.includes("64.0 N·m")) failures.push("Soft-starter 80% voltage estimate did not calculate I proportional to V and T proportional to V squared");
  await page.locator("#ss-v").fill("10");
  if (!(await page.locator("#ss-result").innerText()).includes("20–100%")) failures.push("Soft-starter model did not reject voltage below its stated range");
  await page.locator("#ss-v").fill("60");
  await page.locator("#ss-i").fill("0");
  if (!(await page.locator("#ss-result").innerText()).includes("Enter valid values")) failures.push("Soft-starter model did not reject zero DOL reference current");
  await page.locator("#ss-i").fill("90");
  await page.locator("#ss-language").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      !(await page.locator("#ss-result").innerText()).includes("54.0 A") ||
      !(await page.locator("#ss-note").innerText()).includes("Tilmaama")) failures.push("Soft-starter model result or explanation was not preserved/translated in Afaan Oromoo");
  await page.locator("#ss-language").click();
  if (await page.locator("html").getAttribute("lang") !== "en" ||
      !(await page.locator("#ss-result").innerText()).includes("54.0 A")) failures.push("Soft-starter model did not restore English without losing the calculation");

  await page.goto(base + "/star-delta-motor-starter.html", { waitUntil: "domcontentloaded" });
  if (!(await page.locator("#sdStarOut").innerText()).includes("2.00 × Irated") ||
      !(await page.locator("#sdTorqueOut").innerText()).includes("33.3%")) failures.push("Star-delta default one-third current and torque comparison is incorrect");
  await page.locator("#sdDolCurrent").evaluate(el => { el.value = "7.5"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  if (!(await page.locator("#sdStarOut").innerText()).includes("2.50 × Irated") ||
      !(await page.locator("#sdDolOut").innerText()).includes("7.5 × Irated")) failures.push("Star-delta interactive current estimator did not update from the DOL reference");

  const safetyText = (await page.locator("body").innerText()).toLowerCase();
  for (const required of ["six accessible winding terminals", "mechanical interlocking", "short circuit", "400/690 v"]) {
    if (!safetyText.includes(required)) failures.push("Star-delta lesson is missing key motor/safety requirement: " + required);
  }
  const sequenceText = (await page.locator("#star-delta-illustration").innerText()).toLowerCase();
  if (!sequenceText.includes("star: open") || !sequenceText.includes("delta: open") || !sequenceText.includes("transition")) {
    failures.push("Star-delta diagram does not communicate the break-before-make transition state");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Motor-starter lesson has horizontal overflow at " + width + "px");
  }

  if (failures.length) {
    console.error("Motor-starter model checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Motor-starter checks passed: soft-starter worked estimates and validation, bilingual result preservation, star-delta current/torque comparison, interlock/safety markers and four viewport widths.");
  }
} finally {
  await browser.close();
}
