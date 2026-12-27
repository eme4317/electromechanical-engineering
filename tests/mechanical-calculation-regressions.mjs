import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const close = (actual, expected, tolerance, label) => {
  if (!Number.isFinite(actual) || Math.abs(actual - expected) > tolerance) {
    failures.push(label + ": expected " + expected + " ± " + tolerance + ", received " + actual);
  }
};
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem("eme-language", "en"));
  page.on("pageerror", error => failures.push("Engineering calculation page error: " + error.message));

  const pumpResponse = await page.goto(base + "/centrifugal-pump-performance-project.html", { waitUntil: "domcontentloaded" });
  if (!pumpResponse?.ok()) throw new Error("Pump project did not load");
  const rows = await page.locator(".data-table tbody tr").evaluateAll(items =>
    items.map(row => [...row.querySelectorAll("td")].map(cell => Number(cell.textContent.trim())))
  );
  if (rows.length !== 5) failures.push("Pump dataset should contain exactly five illustrative operating points");
  for (const [index, row] of rows.entries()) {
    const [flowLs, headM, inputKw, hydraulicKw, efficiencyPct] = row;
    const expectedHydraulicKw = 1000 * 9.81 * (flowLs / 1000) * headM / 1000;
    const expectedEfficiencyPct = expectedHydraulicKw / inputKw * 100;
    close(hydraulicKw, expectedHydraulicKw, 0.0015, "Pump row " + (index + 1) + " hydraulic power");
    close(efficiencyPct, expectedEfficiencyPct, 0.15, "Pump row " + (index + 1) + " efficiency");
  }
  const worked = await page.locator(".equation").allInnerTexts();
  if (!worked.some(text => text.includes("1294.92") && text.includes("1.295"))) {
    failures.push("Pump 6 L/s worked example does not show the verified hydraulic-power substitution");
  }
  if (!worked.some(text => text.includes("83.5"))) failures.push("Pump worked example efficiency is missing");
  const peak = await page.locator(".data-table tbody tr").evaluateAll(rows =>
    rows.map(row => Number(row.querySelectorAll("td")[4].textContent.trim()))
  );
  if (peak.length && peak.indexOf(Math.max(...peak)) !== 2) {
    failures.push("Illustrative best-efficiency point should be the 6 L/s third row");
  }

  const shaftResponse = await page.goto(base + "/mechanical-shaft-design-bending-torsion-fatigue.html", { waitUntil: "domcontentloaded" });
  if (!shaftResponse?.ok()) throw new Error("Shaft design lesson did not load");
  const result = page.locator("#ms-out");
  await page.waitForFunction(() => document.querySelector("#ms-out")?.innerText.includes("43.18"));
  let resultText = await result.innerText();
  close(Number(resultText.match(/minimum:\s*([\d.]+)/i)?.[1]), 43.2, 0.1, "Shaft combined-load default diameter");

  await page.locator("#ms-lang").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      await page.locator("#ms-lang").getAttribute("aria-pressed") !== "true") {
    failures.push("Shaft lesson Afaan Oromoo toggle did not update language/accessibility state");
  }
  resultText = await result.innerText();
  close(Number(resultText.match(/minimum:\s*([\d.]+)/i)?.[1]), 43.2, 0.1, "Shaft result after language switch");
  await page.locator("#ms-lang").click();

  await page.locator("#ms-m").fill("0");
  await page.locator("#ms-t").fill("0");
  resultText = await result.innerText();
  close(Number(resultText.match(/minimum:\s*([\d.]+)/i)?.[1]), 0, 0.01, "Zero-load shaft estimate");
  await page.locator("#ms-s").fill("0");
  if (!resultText || !(await result.innerText()).includes("Enter valid")) {
    failures.push("Shaft calculator should reject zero allowable stress");
  }
  await page.locator("#ms-s").fill("80");
  await page.locator("#ms-f").fill("0.9");
  if (!(await result.innerText()).includes("Enter valid")) {
    failures.push("Shaft calculator should reject a design multiplier below 1");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) {
      failures.push("Shaft lesson horizontal overflow at " + width + "px");
    }
  }

  if (failures.length) {
    console.error("Mechanical calculation regression checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Mechanical calculation checks passed: five pump operating points, hydraulic power/efficiency, 6 L/s worked example, shaft combined-load sizing, invalid inputs, bilingual state and four viewport widths.");
  }
} finally {
  await browser.close();
}
