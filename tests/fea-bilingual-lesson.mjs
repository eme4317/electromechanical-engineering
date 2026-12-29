import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem("eme-language", "en"));
  page.on("pageerror", error => failures.push("FEA lesson JavaScript error: " + error.message));
  const response = await page.goto(base + "/finite-element-analysis-structural-simulation.html", { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) throw new Error("FEA lesson did not load");

  const toggle = page.locator("[data-curriculum-language-toggle]");
  if (!(await toggle.isVisible()) || await page.locator("html").getAttribute("lang") !== "en") {
    failures.push("FEA lesson did not start in English with a visible language toggle");
  }
  if (!(await page.locator(".curriculum-english").isVisible())) {
    failures.push("English lesson content is not visible by default");
  }

  await toggle.click();
  const om = page.locator(".curriculum-om");
  if (await page.locator("html").getAttribute("lang") !== "om" || !(await om.isVisible()) ||
      await toggle.getAttribute("aria-pressed") !== "true") {
    failures.push("Afaan Oromoo mode did not activate accessibly");
  }
  const text = await om.innerText();
  for (const phrase of [
    "Gosoota xiinxalaa FEA",
    "Filannoo elementii",
    "Qabeenya material fi ragaa isaa",
    "Mesh quality fi singularity",
    "Gabaasa xiinxalaa keessatti maal galmeessina?"
  ]) {
    if (!text.includes(phrase)) failures.push("Afaan Oromoo FEA section is missing: " + phrase);
  }
  if (text.length < 6500) failures.push("Afaan Oromoo FEA lesson text is unexpectedly short: " + text.length + " characters");

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("FEA lesson has horizontal overflow in Afaan Oromoo at " + width + "px");
  }

  await toggle.click();
  if (await page.locator("html").getAttribute("lang") !== "en" ||
      !(await page.locator(".curriculum-english").isVisible()) ||
      !(await om.isHidden()) ||
      await toggle.getAttribute("aria-pressed") !== "false") {
    failures.push("FEA lesson did not return to English cleanly");
  }

  if (failures.length) {
    console.error("FEA bilingual lesson checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("FEA bilingual lesson checks passed: expanded Oromo technical sections, language toggle, accessibility state and four viewport widths.");
  }
} finally {
  await browser.close();
}
