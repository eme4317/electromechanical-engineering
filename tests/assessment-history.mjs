import { chromium } from "playwright";
const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on("pageerror", error => failures.push("Page error: " + error.message));
  await page.goto(base + "/advanced-engineering-assessment.html", { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.removeItem("eme-assessment-history-v1"));
  await page.reload({ waitUntil: "networkidle" });
  if (!(await page.locator("body").innerText()).includes("Question answers are not saved in your history.")) failures.push("English history privacy explanation is missing");
  if (!(await page.locator("#historySummary").innerText()).includes("No completed attempts")) {
    failures.push("Empty assessment history state did not render");
  }
  await page.locator("#topic").selectOption("Electrical");
  await page.locator("#difficulty").selectOption("Foundation");
  await page.locator("#start").click();
  if (await page.locator(".question").count() !== 1) failures.push("Expected one filtered foundation question");
  await page.locator("#questions .question input[type=number]").fill("4");
  await page.locator("#submit").click();
  if (!(await page.locator("#historySummary").innerText()).includes("best score 100%")) {
    failures.push("Completed attempt was not recorded with its best score");
  }
  if (await page.locator("#historyList li").count() !== 1) failures.push("History should contain one completed attempt");
  const savedHistory = await page.evaluate(() => JSON.parse(localStorage.getItem("eme-assessment-history-v1") || "[]"));
  if (savedHistory.length !== 1 || Object.prototype.hasOwnProperty.call(savedHistory[0] || {}, "answers")) failures.push("Assessment history should store attempt metadata, not question answers");
  await page.reload({ waitUntil: "networkidle" });
  if (await page.locator("#historyList li").count() !== 1) failures.push("Attempt history did not persist after reload");
  if (!(await page.locator("#historyList").innerText()).includes("Electrical")) failures.push("Saved attempt topic was not retained");
  await page.locator("#languageToggle").click();
  await page.waitForFunction(() => document.documentElement.lang === "om" && document.querySelector("#historySummary")?.textContent.includes("Yaalii dhiheenyaa"));
  if (!(await page.locator("body").innerText()).includes("Deebiiwwan gaaffii seenaa keessatti hin kuufaman.")) failures.push("Afaan Oromoo history privacy explanation is missing");
  if (await page.locator("#historyList li").count() !== 1) failures.push("Language switching duplicated a graded attempt");
  if (!(await page.locator("#historySummary").innerText()).includes("Yaalii dhiheenyaa")) failures.push("Assessment history summary did not follow the selected language");
  await page.locator("#languageToggle").click();
  await page.waitForFunction(() => document.documentElement.lang === "en");
  await page.locator("#clearHistory").click();
  if (await page.locator("#historyList li").count() !== 0) failures.push("Clear history did not empty the list");
  if (!(await page.locator("#clearHistory").isDisabled())) failures.push("Clear history should be disabled when empty");
  await page.reload({ waitUntil: "networkidle" });
  if (await page.locator("#historyList li").count() !== 0) failures.push("Cleared history reappeared after reload");
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Horizontal overflow at " + width + "px");
  }
  if (failures.length) {
    console.error("Assessment history checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Assessment history checks passed: empty state, scoring, on-device persistence, topic metadata, clear/reset and four viewport widths.");
  }
} finally { await browser.close(); }
