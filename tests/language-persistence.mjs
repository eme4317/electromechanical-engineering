import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const cases = [
  { path: "/index.html", oromo: "#language", english: "#language" },
  { path: "/motors-basics.html", oromo: "#language", english: "#language" },
  { path: "/three-phase-transformers.html", oromo: "#omBtn", english: "#enBtn" },
  { path: "/star-delta-motor-starter.html", oromo: "#omBtn", english: "#enBtn" },
  { path: "/electrical-power-energy.html", oromo: "#oromoBtn", english: "#englishBtn" },
  { path: "/engineering-formula-reference.html", oromo: "#lang", english: "#lang" },
  { path: "/engineering-calculators.html", oromo: "#language", english: "#language" },
  { path: "/virtual-engineering-laboratory.html", oromo: "#languageToggle", english: "#languageToggle" },
  { path: "/arduino-ats-project.html", oromo: "#oromoBtn", english: "#englishBtn" },
  { path: "/industrial-automation.html", oromo: "#languageBtn", english: "#languageBtn" },
  { path: "/about.html", oromo: "#oromoBtn", english: "#englishBtn" },
  { path: "/privacy.html", oromo: "#omBtn", english: "#enBtn" },
  { path: "/learning-store.html", oromo: "#lang", english: "#lang" },
  { path: "/learning-system.html", oromo: "#systemLanguageToggle", english: "#systemLanguageToggle" },
  { path: "/level-1-engineering-foundations.html", oromo: "[data-curriculum-language-toggle]", english: "[data-curriculum-language-toggle]" }
];

const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  for (const item of cases) {
    await page.goto(base + item.path, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => localStorage.removeItem("eme-language"));
    await page.reload({ waitUntil: "domcontentloaded" });
    if (await page.locator("html").getAttribute("lang") !== "en") {
      failures.push(item.path + ": first visit did not default to English");
    }

    const oromoButton = page.locator(item.oromo).first();
    if (!(await oromoButton.count())) {
      failures.push(item.path + ": Afaan Oromoo control is missing");
      continue;
    }
    await oromoButton.click();
    try {
      await page.waitForFunction(() => document.documentElement.lang === "om", null, { timeout: 4000 });
    } catch {
      failures.push(item.path + ": switching to Afaan Oromoo did not update the document language");
      continue;
    }
    const oromoVisible = await page.evaluate(() => {
      const visible = el => !el.hidden && getComputedStyle(el).display !== "none" && el.getClientRects().length > 0;
      return [...document.querySelectorAll(".om,.curriculum-om")].some(visible) ||
        [...document.querySelectorAll("[data-en][data-om]")].some(el => visible(el) && el.textContent.trim() === el.getAttribute("data-om").trim());
    });
    if (!oromoVisible) failures.push(item.path + ": no Afaan Oromoo content became visible");
    const savedOromo = await page.evaluate(() => localStorage.getItem("eme-language"));
    if (savedOromo !== "om") failures.push(item.path + ": Afaan Oromoo preference was not saved");

    await page.reload({ waitUntil: "domcontentloaded" });
    if (await page.locator("html").getAttribute("lang") !== "om") {
      failures.push(item.path + ": Afaan Oromoo preference was not restored after reload");
    }
    const restoredOromo = await page.evaluate(() => {
      const visible = el => !el.hidden && getComputedStyle(el).display !== "none" && el.getClientRects().length > 0;
      return [...document.querySelectorAll(".om,.curriculum-om")].some(visible) ||
        [...document.querySelectorAll("[data-en][data-om]")].some(el => visible(el) && el.textContent.trim() === el.getAttribute("data-om").trim());
    });
    if (!restoredOromo) failures.push(item.path + ": Afaan Oromoo content did not remain visible after reload");

    await page.locator(item.english).first().click();
    try {
      await page.waitForFunction(() => document.documentElement.lang === "en", null, { timeout: 4000 });
    } catch {
      failures.push(item.path + ": switching back to English failed");
      continue;
    }
    if (await page.evaluate(() => localStorage.getItem("eme-language")) !== "en") {
      failures.push(item.path + ": English preference was not saved");
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    if (await page.locator("html").getAttribute("lang") !== "en") {
      failures.push(item.path + ": English preference was not restored after reload");
    }
  }

  if (failures.length) {
    console.error("EME bilingual language checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("EME bilingual language checks passed: 14 page types, English default, Afaan Oromoo switching, content visibility and cross-reload preference persistence.");
  }
} finally {
  await browser.close();
}
