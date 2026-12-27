import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push("Servo lesson JavaScript error: " + error.message));
  const response = await page.goto(base + "/servo-drives-precision-motion-control.html", { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) throw new Error("Servo lesson did not load");

  const initial = await page.locator("#sd-output").innerText();
  if (!initial.includes("77.82°") || !initial.includes("12.18°")) failures.push("Servo first-order default position/error estimate is incorrect");
  if (!(await page.locator("#sd-curve").getAttribute("d"))) failures.push("Servo response plot is empty for valid default inputs");
  const plotStyle = await page.locator("#sd-plot").getAttribute("style");
  if (!plotStyle || !plotStyle.includes("max-width:640px")) failures.push("Servo response plot must stay compact and readable on mobile");
  if (await page.locator("#sd-plot text").first().getAttribute("font-size") !== "20") failures.push("Servo response plot axis labels must remain legible at phone widths");
  if (!(await page.locator("#references h2.sd-en").innerText()).startsWith("11.")) failures.push("Servo references section must follow the numbered lesson sequence");
  if (!(await page.locator("#references h2.sd-om").innerText()).startsWith("11.")) failures.push("Servo references heading must use matching Afaan Oromoo numbering");
  if (await page.locator('a[href="https://support.industry.siemens.com/cs/attachments/109827474/S210_S-1FK2_S-1FT2_op_instr_0424_en-US.pdf"]').count() < 1) failures.push("Servo lesson must link the official 2024 S210 manual for S-1FK2/S-1FT2 motors");
  if (await page.locator(".sd-flow li").count() !== 4 || await page.locator(".sd-feedback").count() !== 1) failures.push("Servo functional diagram must show four forward stages and feedback");
  if (await page.locator("#illustrate table.sd-en tbody tr").count() !== 4 || await page.locator("#illustrate table.sd-om tbody tr").count() !== 4) failures.push("Servo current/speed/position/feedback comparison must be available in both languages");

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      direction: getComputedStyle(document.querySelector(".sd-flow")).flexDirection,
      font: parseFloat(getComputedStyle(document.querySelector(".sd-flow li strong")).fontSize),
      arrow: getComputedStyle(document.querySelector(".sd-flow li:not(:last-child)"), "::after").content
    }));
    if (layout.documentWidth > layout.width + 2) failures.push("Servo lesson has horizontal overflow at " + width + "px");
    if (layout.font < 14) failures.push("Servo diagram text is too small at " + width + "px");
    if (width <= 390 && (layout.direction !== "column" || layout.arrow !== '"↓"')) failures.push("Servo diagram must become vertical on narrow phones");
    if (width >= 768 && (layout.direction !== "row" || layout.arrow !== '"→"')) failures.push("Servo diagram must be horizontal on wider screens");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  for (const [id, value] of [
    ["#sd-cmd", "0"], ["#sd-cmd", "3601"], ["#sd-tau", "0.04"],
    ["#sd-tau", "5.05"], ["#sd-time", "5.05"], ["#sd-time", ""]
  ]) {
    await page.locator(id).fill(value);
    if (!(await page.locator("#sd-output").innerText()).includes("Check ranges")) failures.push("Servo simulator accepted invalid input " + id + "=" + value);
    if (await page.locator("#sd-curve").getAttribute("d")) failures.push("Servo simulator retained a stale response curve after invalid input");
  }

  await page.locator("#sd-cmd").fill("90");
  await page.locator("#sd-tau").fill("0.4");
  await page.locator("#sd-time").fill("1.2");
  const caseB = await page.locator("#sd-output").innerText();
  if (!caseB.includes("85.52°") || !caseB.includes("4.48°")) failures.push("Servo simulator case B did not match the independently checked response");
  await page.locator("#sd-cmd").fill("180");
  await page.locator("#sd-tau").fill("0.8");
  await page.locator("#sd-time").fill("0.8");
  const caseC = await page.locator("#sd-output").innerText();
  if (!caseC.includes("113.78°") || !caseC.includes("66.22°")) failures.push("Servo simulator case C did not match the independently checked response");

  await page.locator("#sd-lang").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Servo lesson did not switch to Afaan Oromoo");
  for (const id of ["outcomes", "design", "lab", "troubleshoot", "project", "references"]) {
    if (await page.locator("#" + id + " .sd-om").count() === 0 || !(await page.locator("#" + id + " .sd-om").first().isVisible()) || await page.locator("#" + id + " .sd-en").first().isVisible()) failures.push(id + " section did not switch into Afaan Oromoo");
  }
  const extendedOromo = page.locator('section.sd-card.sd-om.om[lang="om"]');
  if (!(await extendedOromo.isVisible())) failures.push("Extended technical Afaan Oromoo notes remain hidden after language switching");
  if (!(await page.locator("#lab").innerText()).includes("Bittaa hin barbaachisu")) failures.push("Servo lab must provide a no-purchase supervised-only boundary");
  if (await page.locator("#design .sd-table.sd-en tbody tr").count() !== 5) failures.push("Servo component-selection matrix must cover five selection groups");
  if (await page.locator("#lab .sd-table.sd-en tbody tr").count() !== 4) failures.push("Servo virtual laboratory must include four response cases");
  if (await page.locator("#troubleshoot .sd-table.sd-en tbody tr").count() !== 5) failures.push("Servo troubleshooting must include five evidence-led scenarios");
  if (await page.locator("#project .sd-table.sd-en tbody tr").count() !== 6) failures.push("Servo mini-project rubric must include six criteria");
  const weights = await page.locator("#project .sd-table.sd-en tbody tr td:nth-child(2)").allTextContents();
  const total = weights.reduce((sum, value) => sum + Number(value.replace("%", "").trim()), 0);
  if (total !== 100) failures.push("Servo project rubric must total 100%; got " + total);

  const answers = { sq1: "a", sq2: "b", sq3: "a", sq4: "b" };
  for (const [name, value] of Object.entries(answers)) await page.locator('input[name="' + name + '"][value="' + value + '"]').check();
  await page.locator("#sd-check").click();
  if (!(await page.locator("#sd-score").innerText()).includes("4/4")) failures.push("Servo knowledge check did not grade four correct answers");
  if (!(await page.locator("#sdf2").innerText()).includes("1 N·m")) failures.push("Afaan Oromoo quiz did not explain the acceleration torque calculation");
  if (!(await page.locator("#sdf4").innerText()).includes("isolation")) failures.push("Afaan Oromoo quiz did not explain the STO isolation boundary");

  await page.locator("#sd-lang").click();
  await page.locator('input[name="sq4"][value="a"]').check();
  await page.locator("#sd-check").click();
  const feedback = await page.locator("#sdf4").innerText();
  if (!feedback.includes("Correct answer: B") || !feedback.includes("does not disconnect all electrical energy")) failures.push("English quiz did not explain that STO is not electrical isolation");

  if (failures.length) {
    console.error("Servo lesson checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Servo lesson checks passed: responsive diagram, simulator validity and response cases, bilingual extended notes/feedback, selection/lab/troubleshooting/project coverage.");
  }
} finally {
  await browser.close();
}
