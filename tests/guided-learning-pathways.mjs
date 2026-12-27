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
  if (failures.length) {
    console.error("Guided learning pathway checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Guided learning pathway checks passed: eight levels, registry-based progress, next-lesson recommendations, completion updates, bilingual labels and four viewport widths.");
  }
} finally {
  await browser.close();
}
