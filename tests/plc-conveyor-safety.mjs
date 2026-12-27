import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem("eme-language", "en"));
  page.on("pageerror", error => failures.push("PLC project JavaScript error: " + error.message));
  const response = await page.goto(base + "/plc-conveyor-project.html", { waitUntil: "domcontentloaded" });
  if (!response?.ok()) throw new Error("PLC conveyor project did not load");
  await page.locator("#languageBtn").waitFor({ state: "visible" });

  const sequence = await page.locator("#sequence").innerText();
  for (const phrase of ["ESTOP_OK", "RUN_MEMORY", "NOT END_SENSOR", "safety circuit or safety controller"]) {
    if (!sequence.toLowerCase().includes(phrase.toLowerCase())) failures.push("PLC sequence/safety explanation missing: " + phrase);
  }

  const testing = await page.locator("#testing").innerText();
  for (const phrase of ["stuck-ON", "stuck-OFF", "power loss", "unexpected automatic restart must be prevented"]) {
    if (!testing.toLowerCase().includes(phrase.toLowerCase())) failures.push("PLC test case missing: " + phrase);
  }

  const safety = await page.locator("#safety").innerText();
  const safetyText = await page.locator("#safety").textContent();
  for (const phrase of [
    "Do not connect a PLC output directly to a motor",
    "machine risk assessment",
    "safety relay or a safety controller",
    "ordinary PLC software",
    "lockout/tagout",
    "Never defeat guards or safety devices"
  ]) {
    if (!safetyText.toLowerCase().includes(phrase.toLowerCase())) {
      failures.push("PLC safety boundary missing: " + phrase);
    }
  }

  await page.locator("#languageBtn").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      await page.locator("#languageBtn").getAttribute("aria-pressed") !== "true" ||
      !(await page.locator("#safety .om").first().isVisible())) {
    failures.push("PLC Afaan Oromoo safety translation did not activate");
  }
  await page.locator("#languageBtn").click();
  if (await page.locator("html").getAttribute("lang") !== "en" ||
      await page.locator("#languageBtn").getAttribute("aria-pressed") !== "false" ||
      !(await page.locator("#safety .en").first().isVisible())) {
    failures.push("PLC English language did not restore");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("PLC project horizontal overflow at " + width + "px");
  }

  if (failures.length) {
    console.error("PLC conveyor safety checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("PLC conveyor safety checks passed: stop logic, emergency-stop boundary, restart prevention, fault tests, bilingual safety content and four viewport widths.");
  }
} finally {
  await browser.close();
}
