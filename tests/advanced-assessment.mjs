import { chromium } from "playwright";
const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", e => failures.push("Page error: " + e.message));
  await page.goto(base + "/advanced-engineering-assessment.html", { waitUntil: "networkidle" });
  if (!(await page.title()).includes("Advanced Engineering Assessments")) failures.push("Missing advanced assessment title");
  if (!(await page.locator("#bankCount").innerText()).includes("32")) failures.push("Question bank count is not 32");
  for (const topic of ["Electrical", "Mechanical", "Automation", "Maintenance"]) {
    await page.locator("#topic").selectOption(topic);
    if (!(await page.locator("#bankCount").innerText()).includes("8 questions available")) failures.push(topic + " topic should have eight questions");
  }
  await page.locator("#topic").selectOption("Electrical");
  await page.locator("#difficulty").selectOption("Foundation");
  if (!(await page.locator("#bankCount").innerText()).includes("1")) failures.push("Topic/difficulty filters did not narrow bank to one question");
  await page.locator("#start").click();
  if (await page.locator(".question").count() !== 1) failures.push("Filtered assessment did not select one available question");
  if (!(await page.locator(".question h2").innerText()).includes("48 V")) failures.push("Expected foundation electrical numerical question not selected");
  await page.locator(".question input[type=number]").fill("4");
  if (!(await page.locator("#answered").innerText()).includes("1 of 1")) failures.push("Numerical answer progress did not update");
  await page.locator("#submit").click();
  if (!(await page.locator("#score").innerText()).startsWith("1 / 1") ||
      !(await page.locator(".question .feedback").innerText()).includes("48/12 = 4 A")) failures.push("Correct numerical answer or worked feedback failed");
  if (!(await page.locator("#submit").isDisabled())) failures.push("Submit button remained active after grading");
  await page.locator("#languageToggle").click();
  await page.waitForTimeout(100);
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      !(await page.locator(".question h2").innerText()).includes("48 V") ||
      !(await page.locator("#languageToggle").innerText()).includes("English")) failures.push("Afaan Oromoo language toggle failed");
  await page.locator("#newAttempt").click();
  if (await page.locator("#result").isVisible()) failures.push("New attempt did not hide previous result");
  if (await page.locator("#submit").isDisabled()) failures.push("New attempt did not re-enable submit");
  await page.locator("#topic").selectOption("all");
  await page.locator("#difficulty").selectOption("all");
  await page.locator("#start").click();
  if (await page.locator(".question").count() !== 8) failures.push("Default randomized attempt did not contain eight questions");
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const d = await page.evaluate(() => ({ width: innerWidth, doc: document.documentElement.scrollWidth }));
    if (d.doc > d.width + 2) failures.push("Horizontal overflow at " + width + "px");
  }
  if (failures.length) {
    console.error("Advanced assessment checks failed:");
    failures.forEach(x => console.error(" - " + x));
    process.exitCode = 1;
  } else console.log("Advanced assessment checks passed: 32-question bank balanced at eight per discipline, topic/difficulty filters, numeric grading, worked feedback, Oromo toggle, new attempts and four viewport widths.");
} finally { await browser.close(); }
