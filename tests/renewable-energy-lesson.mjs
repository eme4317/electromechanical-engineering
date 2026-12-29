import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push("Renewable-energy lesson JavaScript error: " + error.message));
  const response = await page.goto(base + "/renewable-energy-systems-grid-integration.html", { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) throw new Error("Renewable-energy lesson did not load");

  const initial = await page.locator("#re-output").innerText();
  if (!initial.includes("8.18 kW") || !initial.includes("8.02 kW")) failures.push("PV estimator default result is not the independently checked 8.18 kW DC / 8.02 kW AC estimate");

  if (await page.locator(".re-flow li").count() !== 5) failures.push("Solar PV architecture does not show all five conversion/protection stages");
  if (!(await page.locator(".re-flow").getAttribute("aria-label")) || await page.locator(".re-monitor").count() !== 1) failures.push("Solar PV architecture is missing its accessible label or monitoring/control stage");
  if (await page.locator("#design .re-table.en tbody tr").count() !== 4) failures.push("Component-selection matrix must cover four component groups");
  if (await page.locator("#lab .re-table.en tbody tr").count() !== 3) failures.push("Virtual laboratory must include all three operating cases");
  if (!(await page.locator("#lab").innerText()).includes("no purchase required") || !(await page.locator("#lab").innerText()).includes("virtual activity only")) failures.push("Laboratory must provide a no-purchase, safe virtual-only fallback and optional supervised extension");
  if (await page.locator("#troubleshoot .re-table.en tbody tr").count() !== 4) failures.push("Troubleshooting activity must include four evidence-led fault scenarios");
  if (await page.locator("#project .re-table.en tbody tr").count() !== 6) failures.push("PV mini-project rubric must include six assessment criteria");
  const rubricWeights = await page.locator("#project .re-table.en tbody tr td:nth-child(2)").allTextContents();
  const rubricTotal = rubricWeights.reduce((sum, value) => sum + Number(value.replace("%", "").trim()), 0);
  if (rubricTotal !== 100) failures.push("PV mini-project rubric weights must total 100%; got " + rubricTotal);

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      flowDirection: getComputedStyle(document.querySelector(".re-flow")).flexDirection,
      itemFont: parseFloat(getComputedStyle(document.querySelector(".re-flow li strong")).fontSize),
      arrow: getComputedStyle(document.querySelector(".re-flow li:not(:last-child)"), "::after").content
    }));
    if (layout.documentWidth > layout.width + 2) failures.push("Renewable-energy lesson has horizontal overflow at " + width + "px");
    if (layout.itemFont < 14) failures.push("Solar PV diagram text is too small at " + width + "px: " + layout.itemFont + "px");
    if (width <= 390 && (layout.flowDirection !== "column" || layout.arrow !== '"↓"')) failures.push("Solar PV diagram does not switch to a vertical, downward flow on narrow phones");
    if (width >= 768 && (layout.flowDirection !== "row" || layout.arrow !== '"→"')) failures.push("Solar PV diagram does not use a horizontal flow on wider screens");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#re-n").fill("50001");
  if (!(await page.locator("#re-output").innerText()).includes("Check ranges")) failures.push("PV estimator accepted a module count above 50,000");
  await page.locator("#re-n").fill("1.5");
  if (!(await page.locator("#re-output").innerText()).includes("Check ranges")) failures.push("PV estimator accepted a fractional module count");
  await page.locator("#re-n").fill("20");
  await page.locator("#re-g").fill("1401");
  if (!(await page.locator("#re-output").innerText()).includes("Check ranges")) failures.push("PV estimator accepted irradiance above 1,400 W/m²");
  await page.locator("#re-g").fill("800");
  await page.locator("#re-gamma").fill("-1.01");
  if (!(await page.locator("#re-output").innerText()).includes("Check ranges")) failures.push("PV estimator accepted a temperature coefficient below −1%/°C");
  await page.locator("#re-gamma").fill("-0.35");
  await page.locator("#re-eff").fill("100.1");
  if (!(await page.locator("#re-output").innerText()).includes("Check ranges")) failures.push("PV estimator accepted inverter efficiency above 100%");

  await page.locator("#re-n").fill("10");
  await page.locator("#re-w").fill("400");
  await page.locator("#re-g").fill("1000");
  await page.locator("#re-t").fill("25");
  await page.locator("#re-gamma").fill("-0.4");
  await page.locator("#re-eff").fill("97");
  const recalculated = await page.locator("#re-output").innerText();
  if (!recalculated.includes("4.00 kW") || !recalculated.includes("3.88 kW")) failures.push("PV estimator did not recalculate a valid 10 × 400 W reference case");

  await page.locator("#re-language").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Renewable-energy lesson did not switch to Afaan Oromoo");
  if (!(await page.locator(".re-flow strong.om").first().isVisible()) || await page.locator(".re-flow strong.en").first().isVisible()) failures.push("Solar PV flow-stage labels did not switch correctly into Afaan Oromoo");
  for (const id of ["design", "lab", "troubleshoot", "project"]) {
    if (await page.locator("#" + id + " .om").count() === 0 || !(await page.locator("#" + id + " .om").first().isVisible()) || await page.locator("#" + id + " .en").first().isVisible()) failures.push(id + " section did not switch to Afaan Oromoo");
  }
  await page.locator("#re-g").fill("1401");
  if (!(await page.locator("#re-output").innerText()).includes("Daangaa galtee hunda")) failures.push("PV estimator invalid-input guidance is missing in Afaan Oromoo");

  const answers = { rq1: "a", rq2: "a", rq3: "b", rq4: "a", rq5: "b" };
  for (const [name, value] of Object.entries(answers)) {
    await page.locator('input[name="' + name + '"][value="' + value + '"]').check();
  }
  await page.locator("#re-check").click();
  if (!(await page.locator("#re-score").innerText()).includes("5 / 5")) failures.push("Renewable-energy knowledge check did not grade five correct answers");
  if (!(await page.locator("#rf1").innerText()).includes("Sirrii!") || !(await page.locator("#rf1").innerText()).includes("current DC")) failures.push("Afaan Oromoo assessment did not explain the PV DC answer");
  if (!(await page.locator("#rf4").innerText()).includes("Anti-islanding")) failures.push("Afaan Oromoo assessment did not explain anti-islanding");

  await page.locator("#re-language").click();
  await page.locator('input[name="rq1"][value="b"]').check();
  await page.locator("#re-check").click();
  const wrongFeedback = await page.locator("#rf1").innerText();
  if (!wrongFeedback.includes("Correct answer: A") || !wrongFeedback.includes("PV cells produce direct current")) failures.push("English assessment feedback did not explain the correct PV DC answer");
  if (failures.length) {
    console.error("Renewable-energy lesson checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Renewable-energy lesson checks passed: responsive architecture, PV estimator bounds/calculations and bilingual explanatory assessment feedback.");
  }
} finally {
  await browser.close();
}
