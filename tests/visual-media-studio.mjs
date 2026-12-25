import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => failures.push("Page error: " + error.message));
  await page.goto(base + "/engineering-visual-media-studio.html", { waitUntil: "networkidle" });

  const title = await page.title();
  if (!title.includes("Engineering Visual Media Studio")) failures.push("Missing media studio title");
  if (!(await page.locator("h1").innerText()).includes("Engineering Visual Media Studio")) failures.push("Missing media studio heading");

  // Induction motor synchronous speed: 120 f / P.
  if ((await page.locator("#motorSpeed").innerText()).trim() !== "1500 rpm") failures.push("Incorrect initial motor synchronous speed");
  await page.locator("#motorPoles").selectOption("2");
  if ((await page.locator("#motorSpeed").innerText()).trim() !== "3000 rpm") failures.push("Motor pole-count interaction failed");
  await page.locator("#motorFrequency").evaluate(el => { el.value = "60"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  if ((await page.locator("#motorSpeed").innerText()).trim() !== "3600 rpm") failures.push("Motor frequency interaction failed");

  // Ideal transformer turns ratio: V2 = V1 N2 / N1.
  if ((await page.locator("#secondaryVoltage").innerText()).trim() !== "115.0 V") failures.push("Incorrect initial transformer voltage");
  await page.locator("#secondaryTurns").selectOption("200");
  if ((await page.locator("#secondaryVoltage").innerText()).trim() !== "230.0 V") failures.push("Transformer turns-ratio interaction failed");

  // Starter states must be mutually exclusive.
  await page.locator('[data-stage="transition"]').click();
  if (!(await page.locator("#starterStatus").innerText()).includes("Both star and delta")) failures.push("Starter transition explanation failed");
  if ((await page.locator('[data-stage][aria-pressed="true"]').count()) !== 1) failures.push("Starter stage selection is not exclusive");
  await page.locator('[data-stage="delta"]').click();
  if (!(await page.locator("#deltaState").getAttribute("stroke")).includes("087b83")) failures.push("Delta visual state did not update");

  // Pump velocity: Q / (pi D^2 / 4).
  if ((await page.locator("#pumpVelocity").innerText()).trim() !== "2.39 m/s") failures.push("Incorrect initial pump velocity");
  await page.locator("#pumpFlow").evaluate(el => { el.value = "20"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  if ((await page.locator("#pumpVelocity").innerText()).trim() !== "3.98 m/s") failures.push("Pump flow interaction failed");

  await page.locator("#languageToggle").click();
  if ((await page.locator("#languageToggle").innerText()).trim() !== "English") failures.push("Language toggle did not switch to Oromo");
  if (!(await page.locator("#starterStatus").innerText()).includes("Sadarkaa 3")) failures.push("Starter stage translation did not update");

  await page.locator("#motionToggle").click();
  if ((await page.locator("#motionToggle").getAttribute("aria-pressed")) !== "true") failures.push("Animation pause control failed");

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    if (overflow) failures.push("Horizontal overflow at viewport width " + width);
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await page.evaluate(() => getComputedStyle(document.querySelector(".flowline")).animationDuration);
  if (reduced !== "1e-05s" && reduced !== "0.00001s") {
    // Browsers may serialise the reduced duration differently; verify no meaningful animation remains.
    const seconds = parseFloat(reduced);
    if (!(seconds <= 0.001)) failures.push("Reduced-motion preference was not respected: " + reduced);
  }
} catch (error) {
  failures.push(error.stack || String(error));
} finally {
  await browser.close();
}
if (failures.length) {
  console.error("Visual media studio checks failed:");
  failures.forEach(failure => console.error(" - " + failure));
  process.exit(1);
}
console.log("Visual media studio checks passed: four models, equations, language toggle, animation control, reduced motion and four viewport widths.");
