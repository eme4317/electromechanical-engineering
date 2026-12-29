import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const expectedFluxDensity = current => (4 * Math.PI * 1e-7 * 500 * current / 0.001);
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => failures.push("Electromagnetic lesson page error: " + error.message));
  await page.addInitScript(() => localStorage.removeItem("eme-language"));

  const response = await page.goto(base + "/electromagnetic-field-simulation-machines.html", { waitUntil: "domcontentloaded" });
  if (!response?.ok()) throw new Error("Electromagnetic field lesson did not load");
  if (await page.locator("html").getAttribute("lang") !== "en") failures.push("English is not the default lesson language");

  const slider = page.locator("#coilCurrent");
  const output = page.locator("#fluxReadout");
  if (await slider.getAttribute("min") !== "0" || await slider.getAttribute("max") !== "1.2" ||
      await slider.getAttribute("step") !== "0.05") failures.push("Coil-current slider bounds or step are incorrect");

  const checkFlux = async (current, label) => {
    await slider.evaluate((el, value) => {
      el.value = String(value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, current);
    const text = await output.innerText();
    const match = text.match(/estimated B = ([\d.]+) T/);
    const actual = match ? Number(match[1]) : NaN;
    const expected = expectedFluxDensity(current);
    if (!Number.isFinite(actual) || Math.abs(actual - expected) > 0.0006) {
      failures.push(label + ": expected " + expected.toFixed(3) + " T, received " + text);
    }
  };

  await checkFlux(0.4, "Default air-gap flux-density estimate");
  await checkFlux(0, "Zero-current flux-density estimate");
  await checkFlux(0.8, "Mid-range flux-density estimate");
  await checkFlux(1.2, "Maximum-current flux-density estimate");

  const svg = page.locator("#magTitle");
  if (!(await svg.count())) failures.push("Magnetic-circuit SVG title is missing");
  if (!(await page.locator("#magDesc").count())) failures.push("Magnetic-circuit SVG description is missing");
  if (await page.locator("svg[role='img'][aria-labelledby='magTitle magDesc']").count() !== 1) {
    failures.push("Magnetic-circuit diagram is missing its accessible name and description");
  }
  if (!(await page.locator("body").innerText()).includes("saturation")) {
    failures.push("English lesson is missing saturation limitations");
  }
  if (!(await page.locator("body").innerText()).includes("FEMM")) {
    failures.push("English lesson is missing its free finite-element learning resource");
  }

  const englishOutput = await output.innerText();
  const englishEstimate = Number(englishOutput.match(/estimated B = ([\\d.]+) T/)?.[1]);
  if (!Number.isFinite(englishEstimate)) failures.push("English numerical result could not be parsed before language switch");
  await page.locator("[data-curriculum-language-toggle]").click();
  if (await page.locator("html").getAttribute("lang") !== "om") {
    failures.push("Afaan Oromoo toggle did not update document language");
  }
  if (!(await page.locator("body").innerText()).includes("Simuleeshinii Dirree Elektromaagneetikaa")) {
    failures.push("Afaan Oromoo lesson heading did not appear");
  }
  const oromoOutput = await output.innerText();
  const oromoEstimate = Number(oromoOutput.match(/estimated B = ([\\d.]+) T/)?.[1]);
  if (!Number.isFinite(oromoEstimate) || Math.abs(oromoEstimate - englishEstimate) > 0.000001) {
    failures.push("Numerical model value changed or disappeared when switching language: " + oromoOutput);
  }
  if (!(await page.locator("body").innerText()).includes("Daangaa")) {
    failures.push("Afaan Oromoo section is missing its model limitation boundary");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) {
      failures.push("Electromagnetic lesson horizontal overflow at " + width + "px");
    }
  }

  if (failures.length) {
    console.error("Electromagnetic field lesson checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Electromagnetic field lesson checks passed: accessible magnetic-circuit diagram, independently recomputed air-gap model at four input values, model assumptions, free FEMM resource, bilingual language switching, preserved numerical state and four viewport widths.");
  }
} finally {
  await browser.close();
}
