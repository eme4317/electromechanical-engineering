import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.on("pageerror", error => failures.push("Browser error: " + error.message));
  await page.goto(base + "/three-phase-transformers.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.reload({ waitUntil: "domcontentloaded" });

  if (await page.locator("html").getAttribute("lang") !== "en") failures.push("English is not the default lesson language");
  if (!(await page.locator(".eme-curriculum-bridge .en").isVisible())) failures.push("English curriculum bridge is hidden");
  if (await page.locator(".eme-curriculum-bridge .om").isVisible()) failures.push("Oromo curriculum bridge is visible in English mode");

  await page.locator("#omBtn").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Afaan Oromoo toggle did not update document language");
  if (!(await page.locator(".eme-curriculum-bridge .om").isVisible())) failures.push("Oromo curriculum bridge did not appear");
  if (await page.locator(".eme-curriculum-bridge .en").isVisible()) failures.push("English curriculum bridge remained visible in Oromo mode");
  if (!(await page.locator("#txSchematicImage").getAttribute("alt")).startsWith("Fakkii yaadaa")) failures.push("Schematic image alternative text did not translate");
  if (await page.locator("#txVoltageDiagram").getAttribute("aria-label") !== "Walbira qabuu voolteejii jalqabaa fi lammaffaa") failures.push("Voltage diagram accessible name did not translate");
  const oromoChartLabels = page.locator("#txVoltageDiagram tspan.om");
  if (await oromoChartLabels.count() !== 2) failures.push("Expected two Oromo voltage-chart labels");
  if (!(await oromoChartLabels.first().isVisible()) || !(await oromoChartLabels.nth(1).isVisible())) failures.push("Oromo voltage-chart labels are not visible");
  const englishChartLabels = page.locator("#txVoltageDiagram tspan.en");
  if (await englishChartLabels.count() !== 2) failures.push("Expected two English voltage-chart labels");
  if (await englishChartLabels.first().isVisible() || await englishChartLabels.nth(1).isVisible()) failures.push("English voltage-chart labels remain visible in Oromo mode");

  await page.locator("#txRatio").evaluate(el => { el.value = "5"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  if (await page.locator("#txRatioOut").innerText() !== "5.0 : 1") failures.push("Turns-ratio output did not update");
  if (await page.locator("#txVs").innerText() !== "2,200 V") failures.push("Secondary voltage calculation is incorrect at 5:1");
  if (await page.locator("#txIp").innerText() !== "52.5 A") failures.push("Primary current calculation is incorrect");
  if (await page.locator("#txIs").innerText() !== "262.4 A") failures.push("Secondary current calculation is incorrect at 5:1");

  const answers = ["c", "a", "c", "a", "c"];
  for (let i = 0; i < answers.length; i++) {
    await page.locator('#txQuizOm input[name="o' + (i + 1) + '"][value="' + answers[i] + '"]').check();
  }
  await page.locator("#txQuizOmCheck").click();
  if (!(await page.locator("#txQuizOmResult").innerText()).includes("5/5")) failures.push("Oromo assessment did not score all five correct answers");

  await page.reload({ waitUntil: "domcontentloaded" });
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Language preference did not persist after reload");
  await page.locator("#enBtn").click();
  if (await page.locator("html").getAttribute("lang") !== "en") failures.push("Return to English failed");

  if (failures.length) {
    console.error("Transformer lesson tests failed:\n - " + failures.join("\n - "));
    process.exitCode = 1;
  } else {
    console.log("Transformer lesson tests passed: bilingual content, diagrams, accessibility labels, responsive viewport, interactive calculations, assessment and language persistence.");
  }
} finally {
  await browser.close();
}
