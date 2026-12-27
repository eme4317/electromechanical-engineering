import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on("pageerror", error => failures.push("Page error: " + error.message));
  await page.addInitScript(() => {
    localStorage.setItem("eme-language", "en");
    localStorage.setItem("eme-learning-progress-v1", JSON.stringify(["motor-basics", "power-energy"]));
  });
  await page.goto(base + "/learning-system.html", { waitUntil: "networkidle" });
  const cards = page.locator(".guided-pathway-card");
  await page.waitForSelector(".guided-pathway-card[data-guided-level='8']");
  if (await page.locator("#lessonGrid .system-card h3 a[href]").count() === 0) {
    failures.push("Valid .html lesson URLs were not retained by the safe lesson-link validator");
  }
  if (await cards.count() !== 8) failures.push("Expected one guided pathway card for each of the eight curriculum levels");
  const levelTwo = page.locator(".guided-pathway-card[data-guided-level='2']");
  const expectedLevelTwo = await page.evaluate(() => {
    const items = window.EMELearningRegistry.lessons.filter(item => item.level === 2);
    return { total: items.length, done: items.filter(item => ["motor-basics", "power-energy"].includes(item.id)).length };
  });
  if (!(await levelTwo.innerText()).includes(expectedLevelTwo.done + " of " + expectedLevelTwo.total + " resources completed")) {
    failures.push("Level 2 pathway completion count does not match the learning registry");
  }
  if (await levelTwo.locator('a[href="transformers.html"]').count()) {
    failures.push("Suggested lesson link used an incorrect resource URL");
  }
  if (await levelTwo.locator('a[href="three-phase-transformers.html"]').count() !== 1) {
    failures.push("Next uncompleted Level 2 lesson was not recommended");
  }
  await page.locator('#lessonGrid button[data-progress-toggle="transformers"]').click();
  if (!(await levelTwo.innerText()).includes((expectedLevelTwo.done + 1) + " of " + expectedLevelTwo.total + " resources completed")) {
    failures.push("Guided pathway did not update after marking a lesson complete");
  }
  if (await levelTwo.locator('a[href="star-delta-motor-starter.html"]').count() !== 1) {
    failures.push("Suggested next lesson did not advance after completion");
  }
  await page.locator("#systemMenuToggle").click();
  if (await page.locator("#systemMenuToggle").getAttribute("aria-expanded") !== "true") failures.push("Mobile navigation did not open before language selection");
  await page.locator("#systemLanguageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Guided pathways did not follow the Afaan Oromoo language selection");
  if (!(await page.locator("#guidedPathwaysTitle").innerText()).includes("Daandiiwwan")) failures.push("Guided pathway heading did not translate");
  if (!(await levelTwo.innerText()).includes("Barnoota itti aanu")) failures.push("Guided pathway next-lesson label did not translate");
  if (!(await levelTwo.innerText()).includes("Sarkiyuutii")) failures.push("Level focus did not translate into Afaan Oromoo");
  await page.locator("#systemLanguageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "en") failures.push("Guided pathway language switch did not return to English");
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Horizontal overflow at " + width + "px");
  }
  await page.evaluate(() => {
    const item = window.EMELearningRegistry.lessons[0];
    item.title = '<img src=x onerror=alert(1)> XSS-CHECK';
    item.note = '<svg onload=alert(2)>untrusted note</svg>';
    item.url = 'javascript:alert(3)';
    item.next = ['javascript:alert(4)'];
    const level = window.EMELearningRegistry.levels.find(entry => entry.id === item.level);
    if (level) level.url = "javascript:alert(5)";
  });
  await page.locator("#systemSearch").fill("xss-check");
  const injectedCard = page.locator("#lessonGrid .system-card").filter({ hasText: "XSS-CHECK" }).first();
  if (await injectedCard.count() !== 1) failures.push("Malicious registry fixture did not render for the security regression");
  if (await page.locator("#lessonGrid img, #lessonGrid svg").count() !== 0) failures.push("Lesson registry text created executable HTML elements");
  if ((await injectedCard.locator("h3").innerText()) !== '<img src=x onerror=alert(1)> XSS-CHECK') failures.push("Untrusted lesson title was not preserved as literal text");
  if ((await injectedCard.locator("p").first().innerText()) !== '<svg onload=alert(2)>untrusted note</svg>') failures.push("Untrusted lesson note was not preserved as literal text");
  if (await injectedCard.locator("h3 a").getAttribute("href") !== null) failures.push("Unsafe javascript: lesson URL was not rejected");
  if (await injectedCard.locator("h3 a").getAttribute("aria-disabled") !== "true") failures.push("Rejected lesson URL was not marked unavailable");
  if (await injectedCard.locator(".system-links a").last().getAttribute("href") !== null) failures.push("Unsafe javascript: next-step URL was not rejected");
  await page.locator("#clearLearningProgress").click();
  const injectedLevel = await page.evaluate(() => window.EMELearningRegistry.lessons[0].level);
  const pathwayCard = page.locator('.guided-pathway-card[data-guided-level="' + injectedLevel + '"]');
  if (await pathwayCard.locator('a[href^="javascript:"], a[href^="data:"]').count() !== 0) failures.push("Unsafe pathway or curriculum URL was rendered as a clickable link");
  if (await pathwayCard.locator('a[aria-disabled="true"]').count() < 2) failures.push("Rejected pathway and curriculum links were not marked unavailable");
  if (failures.length) {
    console.error("Guided learning pathway checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Guided learning pathway checks passed: eight levels, registry-based progress, next-lesson recommendations, completion updates, bilingual labels, registry HTML/link injection rejection and four viewport widths.");
  }
} finally {
  await browser.close();
}
