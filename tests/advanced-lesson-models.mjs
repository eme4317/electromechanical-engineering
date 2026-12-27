import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const close = (actual, expected, tolerance, label) => {
  if (!Number.isFinite(actual) || Math.abs(actual - expected) > tolerance) {
    failures.push(label + ": expected " + expected + " ± " + tolerance + ", received " + actual);
  }
};
const readNumber = async (page, selector, pattern) => {
  const value = await page.locator(selector).innerText();
  const match = value.match(pattern);
  return match ? Number(match[1]) : NaN;
};
const setRange = async (page, selector, value) => page.locator(selector).evaluate((el, next) => {
  el.value = String(next);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}, value);

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem("eme-language", "en"));
  page.on("pageerror", error => failures.push("Advanced lesson page error: " + error.message));

  // Advanced AC circuit lesson: independently verify the live series-RL model.
  const circuitResponse = await page.goto(base + "/advanced-electrical-circuit-analysis.html", { waitUntil: "domcontentloaded" });
  if (!circuitResponse?.ok()) throw new Error("Advanced electrical circuit lesson did not load");
  await page.waitForFunction(() => document.querySelector("#rlP")?.textContent.includes("W"));
  close(await readNumber(page, "#rlXL", /^([\d.]+)/), 31.42, 0.02, "Series-RL inductive reactance");
  close(await readNumber(page, "#rlZ", /^([\d.]+)/), Math.hypot(20, 2 * Math.PI * 50 * 0.1), 0.02, "Series-RL impedance magnitude");
  close(await readNumber(page, "#rlI", /^([\d.]+)/), 230 / Math.hypot(20, 2 * Math.PI * 50 * 0.1), 0.02, "Series-RL RMS current");
  close(await readNumber(page, "#rlPF", /^([\d.]+)/), 20 / Math.hypot(20, 2 * Math.PI * 50 * 0.1), 0.002, "Series-RL lagging power factor");
  close(await readNumber(page, "#rlP", /^([\d.]+)/), Math.pow(230 / Math.hypot(20, 2 * Math.PI * 50 * 0.1), 2) * 20, 1.2, "Series-RL real power");

  await setRange(page, "#rlVoltage", 120);
  await setRange(page, "#rlFrequency", 60);
  await setRange(page, "#rlResistance", 30);
  await setRange(page, "#rlInductance", 200);
  const xl = 2 * Math.PI * 60 * 0.2;
  const z = Math.hypot(30, xl);
  close(await readNumber(page, "#rlXL", /^([\d.]+)/), xl, 0.02, "Updated RL reactance");
  close(await readNumber(page, "#rlZ", /^([\d.]+)/), z, 0.02, "Updated RL impedance");
  close(await readNumber(page, "#rlI", /^([\d.]+)/), 120 / z, 0.02, "Updated RL current");
  close(await readNumber(page, "#rlP", /^([\d.]+)/), Math.pow(120 / z, 2) * 30, 0.8, "Updated RL real power");

  const circuitValuesBeforeLanguage = await Promise.all(["#rlXL", "#rlZ", "#rlI", "#rlPF", "#rlP"].map(s => page.locator(s).innerText()));
  await page.locator("[data-curriculum-language-toggle]").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      await page.locator("[data-curriculum-language-toggle]").getAttribute("aria-pressed") !== "true") {
    failures.push("Advanced circuit lesson Oromo toggle did not update document/accessibility state");
  }
  const circuitValuesAfterLanguage = await Promise.all(["#rlXL", "#rlZ", "#rlI", "#rlPF", "#rlP"].map(s => page.locator(s).innerText()));
  if (JSON.stringify(circuitValuesAfterLanguage) !== JSON.stringify(circuitValuesBeforeLanguage)) {
    failures.push("Advanced circuit model values changed when switching language");
  }
  await page.locator("[data-curriculum-language-toggle]").click();

  for (const [index, answer] of ["a", "b", "c", "a"].entries()) {
    await page.locator('input[name="cq' + (index + 1) + '"][value="' + answer + '"]').check();
  }
  await page.locator("#circuitQuizCheck").click();
  if (!(await page.locator("#circuitQuizResult").innerText()).includes("4/4")) {
    failures.push("Advanced circuit quiz did not award 4/4 for the keyed answer set");
  }
  await page.locator("#circuitQuiz").evaluate(form => form.reset());
  await page.locator('input[name="cq1"][value="a"]').check();
  await page.locator("#circuitQuizCheck").click();
  if (!(await page.locator("#circuitQuizResult").innerText()).includes("Answer all four")) {
    failures.push("Advanced circuit quiz should require all four answers before scoring");
  }

  // Dynamics/vibration model: check natural frequency, damping and invalid-input handling.
  const dynamicsResponse = await page.goto(base + "/advanced-engineering-mechanics-dynamics-vibration.html", { waitUntil: "domcontentloaded" });
  if (!dynamicsResponse?.ok()) throw new Error("Advanced dynamics and vibration lesson did not load");
  await page.waitForFunction(() => document.querySelector("#dv-result")?.textContent.includes("Natural frequency"));
  let output = await page.locator("#dv-result").innerText();
  close(Number(output.match(/Natural frequency:\s*([\d.]+)/)?.[1]), Math.sqrt(20000 / 5) / (2 * Math.PI), 0.002, "SDOF natural frequency");
  close(Number(output.match(/Damping ratio ζ:\s*([\d.]+)/)?.[1]), 40 / (2 * Math.sqrt(20000 * 5)), 0.0002, "SDOF damping ratio");
  if (!output.includes("underdamped")) failures.push("Default vibration model should classify the system as underdamped");

  await page.locator("#dv-c").fill(String(2 * Math.sqrt(20000 * 5)));
  if (!(await page.locator("#dv-result").innerText()).includes("critically damped")) {
    failures.push("Vibration model did not identify critical damping");
  }
  await page.locator("#dv-c").fill("700");
  if (!(await page.locator("#dv-result").innerText()).includes("overdamped")) {
    failures.push("Vibration model did not identify overdamping");
  }
  await page.locator("#dv-c").fill("40");
  await page.locator("#dv-m").fill("0");
  if (!(await page.locator("#dv-result").innerText()).includes("Enter positive mass")) {
    failures.push("Vibration model should reject zero mass and clear its response graph");
  }
  const clearedPath = await page.locator("#dv-response-path").getAttribute("d");
  if (clearedPath) failures.push("Invalid vibration input should clear the response curve");

  await page.locator("#dv-m").fill("5");
  // The dynamics page starts in English; keep its controls visible for the numeric assertion.
  if (await page.locator("html").getAttribute("lang") !== "en") {
    failures.push("Dynamics lesson should remain in English before the zero-frequency numeric assertion");
  }
  await page.locator("#dv-f").fill("0");
  await page.waitForFunction(() => document.querySelector("#dv-result")?.textContent.includes("magnification"));
  output = await page.locator("#dv-result").innerText();
  const zeroFrequencyMatch = output.match(/Steady-state magnification\\s*M:\\s*(\\d+(?:\\.\\d+)?)/i);
  if (!zeroFrequencyMatch) {
    const values = await page.locator("#dv-m, #dv-k, #dv-c, #dv-f").evaluateAll(nodes => nodes.map(node => node.value));
    failures.push("Zero-frequency output label missing; result=" + output + "; inputs=" + JSON.stringify(values));
  }
  close(Number(zeroFrequencyMatch?.[1]), 1, 0.002, "Zero-frequency magnification");
  const dynamicsBeforeLanguage = await page.locator("#dv-result").innerText();
  await page.locator("[data-curriculum-language-toggle]").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      await page.locator("[data-curriculum-language-toggle]").getAttribute("aria-pressed") !== "true") {
    failures.push("Dynamics lesson Oromo toggle did not update document/accessibility state");
  }
  if (await page.locator("#dv-result").innerText() !== dynamicsBeforeLanguage) {
    failures.push("Vibration model result changed when switching language");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) {
      failures.push("Advanced lesson horizontal overflow at " + width + "px");
    }
  }

  if (failures.length) {
    console.error("Advanced lesson model regression checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Advanced lesson checks passed: series-RL equations and live inputs, circuit quiz completeness/scoring, SDOF natural frequency/damping classifications, invalid-input handling, bilingual result preservation and four viewport widths.");
  }
} finally {
  await browser.close();
}
