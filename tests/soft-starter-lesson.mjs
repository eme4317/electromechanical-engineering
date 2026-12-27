import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push("Soft-starter lesson JavaScript error: " + error.message));
  const response = await page.goto(base + "/soft-starters-three-phase-motors.html", { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) throw new Error("Soft-starter lesson did not load");

  const initial = await page.locator("#ss-result").innerText();
  if (!initial.includes("54.0 A") || !initial.includes("36.0%")) failures.push("Default soft-starter estimate must be 54 A and 36% of rated torque");
  if (await page.locator(".ss-flow li").count() !== 5) failures.push("Soft-starter diagram must show five functional stages");
  if (!(await page.locator(".ss-flow").getAttribute("aria-label")) || await page.locator(".ss-control").count() !== 1 || await page.locator(".ss-bypass").count() !== 1) failures.push("Soft-starter diagram must identify control and bypass functions");

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      direction: getComputedStyle(document.querySelector(".ss-flow")).flexDirection,
      font: parseFloat(getComputedStyle(document.querySelector(".ss-flow li strong")).fontSize),
      arrow: getComputedStyle(document.querySelector(".ss-flow li:not(:last-child)"), "::after").content
    }));
    if (layout.documentWidth > layout.width + 2) failures.push("Soft-starter lesson has horizontal overflow at " + width + "px");
    if (layout.font < 14) failures.push("Soft-starter diagram text is too small at " + width + "px");
    if (width <= 390 && (layout.direction !== "column" || layout.arrow !== '"↓"')) failures.push("Soft-starter diagram must become vertical on narrow phones");
    if (width >= 768 && (layout.direction !== "row" || layout.arrow !== '"→"')) failures.push("Soft-starter diagram must be horizontal on wider screens");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  for (const [id, value, phrase] of [
    ["#ss-v", "19", "Check ranges"],
    ["#ss-v", "101", "Check ranges"],
    ["#ss-i", "2001", "Check ranges"],
    ["#ss-t", "501", "Check ranges"],
    ["#ss-v", "60.5", "Check ranges"]
  ]) {
    await page.locator(id).fill(value);
    if (!(await page.locator("#ss-result").innerText()).includes(phrase)) failures.push("Soft-starter estimator accepted invalid input " + id + "=" + value);
  }
  await page.locator("#ss-v").fill("50");
  await page.locator("#ss-i").fill("90");
  await page.locator("#ss-t").fill("100");
  const halfVoltage = await page.locator("#ss-result").innerText();
  if (!halfVoltage.includes("45.0 A") || !halfVoltage.includes("25.0%")) failures.push("At 50% voltage the model must estimate 45 A and 25% torque");
  await page.locator("#ss-v").fill("80");
  const highVoltage = await page.locator("#ss-result").innerText();
  if (!highVoltage.includes("72.0 A") || !highVoltage.includes("64.0%")) failures.push("At 80% voltage the model must estimate 72 A and 64% torque");

  await page.locator("#ss-language").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Soft-starter lesson did not switch to Afaan Oromoo");
  for (const id of ["outcomes", "design", "lab", "troubleshoot", "project", "references"]) {
    if (await page.locator("#" + id + " .om").count() === 0 || !(await page.locator("#" + id + " .om").first().isVisible()) || await page.locator("#" + id + " .en").first().isVisible()) failures.push(id + " section did not switch into Afaan Oromoo");
  }
  const labText = await page.locator("#lab").innerText();
  if (!labText.includes("No purchase is required")) failures.push("Soft-starter lab must have a zero-purchase supervised-only boundary");
  if (await page.locator("#design .ss-table.en tbody tr").count() !== 4) failures.push("Soft-starter selection matrix must cover four component groups");
  if (await page.locator("#lab .ss-table.en tbody tr").count() !== 4) failures.push("Soft-starter virtual lab must include four voltage cases");
  if (await page.locator("#troubleshoot .ss-table.en tbody tr").count() !== 5) failures.push("Soft-starter troubleshooting must include five evidence-led scenarios");
  if (await page.locator("#project .ss-table.en tbody tr").count() !== 6) failures.push("Soft-starter project rubric must include six criteria");
  const weights = await page.locator("#project .ss-table.en tbody tr td:nth-child(2)").allTextContents();
  const total = weights.reduce((sum, value) => sum + Number(value.replace("%", "").trim()), 0);
  if (total !== 100) failures.push("Soft-starter project rubric must total 100%; got " + total);

  const answers = { sq1: "a", sq2: "b", sq3: "b", sq4: "a", sq5: "a" };
  for (const [name, value] of Object.entries(answers)) await page.locator('input[name="' + name + '"][value="' + value + '"]').check();
  await page.locator("#ss-check").click();
  if (!(await page.locator("#ss-score").innerText()).includes("5 / 5")) failures.push("Soft-starter quiz did not grade five correct answers");
  if (!(await page.locator("#sf2").innerText()).includes("0.50²")) failures.push("Afaan Oromoo quiz must explain the voltage-squared torque law");
  if (!(await page.locator("#sf4").innerText()).includes("thyristors")) failures.push("Afaan Oromoo quiz must explain the bypass contactor function");

  await page.locator("#ss-language").click();
  await page.locator('input[name="sq2"][value="a"]').check();
  await page.locator("#ss-check").click();
  const feedback = await page.locator("#sf2").innerText();
  if (!feedback.includes("Correct answer: B") || !feedback.includes("0.50² = 0.25")) failures.push("English quiz feedback must explain the torque calculation");
  if (failures.length) {
    console.error("Soft-starter lesson checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Soft-starter lesson checks passed: responsive diagram, input bounds, current/torque estimates, bilingual explanations, selection/lab/troubleshooting/project coverage.");
  }
} finally {
  await browser.close();
}
