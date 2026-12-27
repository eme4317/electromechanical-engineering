import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on("pageerror", error => failures.push("Page error: " + error.message));
  await page.addInitScript(() => {
    localStorage.setItem("eme-learning-progress-v1", JSON.stringify(["motor-basics", "power-energy"]));
    localStorage.setItem("eme-assessment-history-v1", JSON.stringify([
      { date: "2026-12-27T08:00:00.000Z", score: 9, total: 10, percent: 90, topic: "Mechanical", difficulty: "Intermediate" },
      { date: "2026-12-26T08:00:00.000Z", score: 8, total: 10, percent: 80, topic: "Electrical", difficulty: "Foundation" },
      { date: "2026-12-25T08:00:00.000Z", score: 7, total: 10, percent: 70, topic: "<img src=x onerror=alert(1)>", difficulty: "Advanced" },
      { date: "2026-12-24T08:00:00.000Z", score: 20, total: 10, percent: 200, topic: "Electrical", difficulty: "Advanced" }
    ]));
  });
  await page.goto(base + "/learning-system.html", { waitUntil: "networkidle" });
  await page.waitForSelector("#learningProgress .assessment-summary");
  const total = await page.evaluate(() => window.EMELearningRegistry.lessons.length);
  const progressText = await page.locator("#learningProgress").innerText();
  if (!progressText.includes("2 of " + total + " resources completed")) failures.push("Learning completion count was not rendered");
  const summary = page.locator("#learningProgress .assessment-summary");
  const summaryText = await summary.innerText();
  if (!summaryText.includes("3 recent attempts") || !summaryText.includes("best score 90%")) failures.push("Assessment summary count or best score is incorrect");
  if (await summary.locator("li").count() !== 3) failures.push("Invalid assessment history records were not filtered");
  if (!summaryText.includes("Mechanical") || !summaryText.includes("Electrical")) failures.push("Recent assessment topics were not displayed");
  if (await summary.locator("img,script,iframe").count() !== 0) failures.push("Assessment metadata was rendered as HTML instead of safe text");
  if (!summaryText.includes("<img src=x onerror=alert(1)>")) failures.push("Untrusted topic text was not preserved as literal text");
  if (await summary.locator('a[href="advanced-engineering-assessment.html"]').count() !== 1) failures.push("Dashboard link to advanced assessments is missing");

  await page.locator("#systemMenuToggle").click();
  if (await page.locator("#systemMenuToggle").getAttribute("aria-expanded") !== "true") failures.push("Mobile learning-system navigation did not open");
  await page.locator("#systemLanguageToggle").click();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.documentElement.lang === "om" && document.querySelector("#assessmentSummaryTitle")?.textContent.includes("Yaaliiwwan"));
  const oromoSummary = await summary.innerText();
  if (!oromoSummary.includes("Yaaliiwwan dhiheenyaa 3") || !oromoSummary.includes("qabxii gaarii 90%")) failures.push("Assessment summary did not translate into Afaan Oromoo");
  if (!oromoSummary.includes("Makaanikaa") || !oromoSummary.includes("Elektirikii")) failures.push("Assessment topics were not translated into Afaan Oromoo");

  await page.locator("#clearLearningProgress").click();
  const afterReset = await page.locator("#learningProgress").innerText();
  if (!afterReset.includes("0 / " + total + " barnoota xumurame")) failures.push("Reset progress did not clear lesson completion");
  if (!afterReset.includes("Yaaliiwwan dhiheenyaa 3")) failures.push("Resetting lesson progress incorrectly deleted assessment history");
  const storedHistory = await page.evaluate(() => JSON.parse(localStorage.getItem("eme-assessment-history-v1") || "[]"));
  if (storedHistory.length !== 4) failures.push("Learning progress reset altered the separate assessment-history record");

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Horizontal overflow at " + width + "px");
  }
  if (failures.length) {
    console.error("Learning dashboard summary checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Learning dashboard summary checks passed: local progress, assessment history, validation, safe text rendering, Oromo translation, independent reset and four viewport widths.");
  }
} finally {
  await browser.close();
}
