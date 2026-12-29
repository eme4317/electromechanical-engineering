import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => failures.push("Page error: " + error.message));
  await page.addInitScript(() => localStorage.removeItem("eme-language"));
  await page.goto(base + "/virtual-engineering-laboratory.html", { waitUntil: "domcontentloaded" });
  const value = id => page.locator("#" + id).innerText();
  if (await value("apparentPower") !== "6.93 kVA") failures.push("Three-phase apparent power default should be 6.93 kVA");
  if (await value("activePower") !== "5.54 kW") failures.push("Three-phase active power default should be 5.54 kW");
  if (await value("reactivePower") !== "4.16 kVAr") failures.push("Three-phase reactive power default should be 4.16 kVAr");
  if (await value("powerAngle") !== "36.87°") failures.push("Three-phase power-factor angle default should be 36.87 degrees");

  await page.locator("#threePhaseVoltage").evaluate(el => { el.value = "480"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#threePhaseCurrent").evaluate(el => { el.value = "20"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#powerFactor").evaluate(el => { el.value = "1"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  if (await value("apparentPower") !== "16.63 kVA" || await value("activePower") !== "16.63 kW") failures.push("Unity power factor calculation is incorrect");
  if (await value("reactivePower") !== "0.00 kVAr" || await value("powerAngle") !== "0.00°") failures.push("Unity power factor should produce zero reactive power and angle");

  await page.locator("#powerFactor").evaluate(el => { el.value = "0.6"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  const voltage = 480, current = 20, pf = 0.6;
  const apparent = Math.sqrt(3) * voltage * current / 1000;
  const active = apparent * pf;
  const reactive = apparent * Math.sqrt(1 - pf * pf);
  if (await value("apparentPower") !== apparent.toFixed(2) + " kVA") failures.push("Apparent power does not match independent recomputation");
  if (await value("activePower") !== active.toFixed(2) + " kW") failures.push("Active power does not match independent recomputation");
  if (await value("reactivePower") !== reactive.toFixed(2) + " kVAr") failures.push("Reactive power does not match independent recomputation");

  if (await value("secondaryVoltage") !== "115.0 V") failures.push("Transformer default secondary voltage should be 115.0 V");
  if (await value("primaryCurrent") !== "2.50 A") failures.push("Transformer default primary current should be 2.50 A");
  if (await value("transformerPower") !== "575 VA") failures.push("Transformer default apparent power should be 575 VA");
  if (await value("turnsRatio") !== "0.500") failures.push("Transformer default turns ratio should be 0.500");
  await page.locator("#secondaryTurns").evaluate(el => { el.value = "1000"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#secondaryCurrent").evaluate(el => { el.value = "10"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  const vp = 230, np = 500, ns = 1000, is = 10, ratio = ns / np;
  if (await value("secondaryVoltage") !== (vp * ratio).toFixed(1) + " V") failures.push("Transformer step-up secondary voltage is incorrect");
  if (await value("primaryCurrent") !== (is * ratio).toFixed(2) + " A") failures.push("Transformer ideal primary current is incorrect");
  if (await value("transformerPower") !== (vp * ratio * is).toFixed(0) + " VA") failures.push("Transformer ideal power balance is incorrect");
  await page.locator("#primaryTurns").evaluate(el => { el.value = "1000"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  const stepDownRatio = 1000 / 1000;
  if (await value("turnsRatio") !== stepDownRatio.toFixed(3)) failures.push("Transformer equal-turn ratio is incorrect");
  if (!(await page.locator("body").innerText()).includes("Ideal single-phase transformer model")) failures.push("Transformer model assumptions are missing");
  if (!(await page.locator("#transformerDiagramTitle").evaluate(el => el.textContent)).includes("Ideal transformer")) failures.push("Transformer diagram accessible title is missing");
  if (!(await page.locator("body").innerText()).includes("Assumptions: balanced sinusoidal load")) failures.push("Three-phase model assumptions are missing");
  if (!(await page.locator("body").innerText()).includes("Do not connect a phone or computer to live electrical circuits")) failures.push("Laboratory safety boundary is missing");
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Three-phase model did not switch to Afaan Oromoo");
  if (!(await page.locator("#threePhaseTitle").innerText()).includes("madaalawaa")) failures.push("Three-phase lesson title did not translate");
  if (!(await page.locator("#powerTriangleTitle").evaluate(el => el.textContent)).includes("Roga humnaa")) failures.push("Power-triangle accessible title did not translate");
  if (!(await page.locator("#transformerTitle").innerText()).includes("Transformer yaad-rimee")) failures.push("Transformer title did not translate");
  if (!(await page.locator("#reactivePower").innerText()).includes("kVAr")) failures.push("Reactive power unit disappeared after language change");

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Three-phase lab has horizontal overflow at " + width + "px");
  }
  if (failures.length) {
    console.error("Three-phase power lab checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Three-phase power lab checks passed: independent P/Q/S calculations, unity PF, live controls, bilingual labels, assumptions, safety boundary and four viewport widths.");
  }
} finally {
  await browser.close();
}
