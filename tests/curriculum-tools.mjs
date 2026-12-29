import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const cases = [
  { path: "industrial-maintenance-engineering-work-management.html", type: "maintenance", expected: ["85.0%", "60.0%"], omExpected: ["Sagantaa irratti xumurame", "Hojii karoorfame"] },
  { path: "reliability-engineering-fmea-root-cause-analysis.html", type: "reliability", expected: ["81.87%", "99.01%"], omExpected: ["Availability yeroo dhaabbataa"] },
  { path: "industrial-condition-monitoring-predictive-maintenance.html", type: "condition", expected: ["24.500 Hz", "49.000 Hz"], omExpected: ["Saffisa naanna"] },
  { path: "industrial-asset-management-lifecycle-engineering.html", type: "asset", expected: ["35300.00"], omExpected: ["Baasi waliigalaa"] },
  { path: "industrial-safety-risk-assessment-permit-to-work.html", type: "safety", expected: ["20", "10"], omExpected: ["Risk score jalqabaa", "Risk score hafaa"] },
  { path: "engineering-research-methodology-experimental-design.html", type: "research", expected: ["10.1000", "0.1581"], omExpected: ["Giddugaleessa", "SD sample"] },
  { path: "engineering-innovation-product-development.html", type: "product", expected: ["Option A: 44", "Option B: 44"], omExpected: ["Filannoo A: 44", "Filannoo B: 44"] },
  { path: "advanced-electromechanical-research-capstone.html", type: "capstone", expected: ["75.0%"], omExpected: ["Uwwisa requirement mirkanaa"] },
];

const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => failures.push("Browser JavaScript error: " + error.message));

  for (const item of cases) {
    const response = await page.goto(base + "/" + item.path, { waitUntil: "domcontentloaded" });
    if (!response || !response.ok()) {
      failures.push(item.path + ": page did not load");
      continue;
    }

    const english = page.locator('.curriculum-english [data-calculator="' + item.type + '"]');
    if (await english.count() !== 1) {
      failures.push(item.path + ": expected one English " + item.type + " calculator");
      continue;
    }

    await english.locator("[data-calc-run]").click();
    const result = await english.locator("[data-calc-output]").innerText();
    for (const expected of item.expected) {
      if (!result.includes(expected)) failures.push(item.path + ": missing expected result " + expected + " in " + result);
    }

    await page.locator("[data-curriculum-language-toggle]").click();
    if (await page.locator("html").getAttribute("lang") !== "om") {
      failures.push(item.path + ": language toggle did not switch to Afaan Oromoo");
    }
    const oromo = page.locator('.curriculum-om [data-calculator="' + item.type + '"]');
    if (await oromo.count() !== 1 || !(await oromo.isVisible())) {
      failures.push(item.path + ": Afaan Oromoo calculator is missing or hidden");
    } else {
      await oromo.locator("[data-calc-run]").click();
      const omResult = await oromo.locator("[data-calc-output]").innerText();
      if (!omResult || omResult.includes("Results will appear")) failures.push(item.path + ": Afaan Oromoo calculator did not produce a result");
      for (const expected of item.omExpected || []) {
        if (!omResult.includes(expected)) failures.push(item.path + ": missing Afaan Oromoo result label " + expected + " in " + omResult);
      }
    }

    await page.locator("[data-curriculum-language-toggle]").click();
    if (await page.locator("html").getAttribute("lang") !== "en") {
      failures.push(item.path + ": language toggle did not return to English");
    }

    if (item.type === "condition") {
      const lab = page.locator(".curriculum-english [data-vibration-lab]");
      if (await lab.count() !== 1) failures.push(item.path + ": expected one synthetic vibration lab");
      else {
        await lab.locator("[data-vibration-run]").click();
        if (!(await lab.locator("[data-vibration-waveform] svg").count()) ||
            !(await lab.locator("[data-vibration-spectrum] svg").count()) ||
            !(await lab.locator("[data-vibration-summary]").innerText()).includes("24.50 Hz") ||
            !(await lab.locator("[data-vibration-summary]").innerText()).includes("49.00 Hz") ||
            !(await lab.locator("[data-vibration-summary]").innerText()).includes("Nyquist = 128.0 Hz") ||
            !(await lab.locator("[data-vibration-summary]").innerText()).includes("Δf = 0.500 Hz")) {
          failures.push(item.path + ": synthetic waveform/FFT calculation or sampling metadata incorrect");
        }
        await lab.locator("[data-vibration-rpm]").fill("0");
        await lab.locator("[data-vibration-run]").click();
        if (!(await lab.locator("[data-vibration-summary]").innerText()).includes("RPM value from 1 to 100000")) {
          failures.push(item.path + ": vibration lab accepted zero RPM");
        }
        await lab.locator("[data-vibration-rpm]").fill("1470");
        await lab.locator("[data-vibration-rate]").selectOption("256");
        await lab.locator("[data-vibration-run]").click();
        const waveform = lab.locator("[data-vibration-waveform] svg");
        const waveformLabel = await waveform.getAttribute("aria-label");
        if (!waveformLabel?.includes("Unwindowed")) {
          failures.push(item.path + ": time waveform does not identify the unwindowed signal");
        }
        const waveformPath = await waveform.locator("path").nth(1).getAttribute("d");
        const coordinates = (waveformPath.match(/-?[0-9]+(?:[.][0-9]+)?/g) || []).map(Number);
        const sampleCount = 512;
        const sampleRate = 256;
        const lastIndex = sampleCount - 1;
        const f1 = 1470 / 60;
        const rawLast = Math.sin(2 * Math.PI * f1 * lastIndex / sampleRate) +
          0.35 * Math.sin(2 * Math.PI * 2 * f1 * lastIndex / sampleRate);
        let rawMax = 0;
        for (let i = 0; i < sampleCount; i++) {
          const value = Math.sin(2 * Math.PI * f1 * i / sampleRate) +
            0.35 * Math.sin(2 * Math.PI * 2 * f1 * i / sampleRate);
          rawMax = Math.max(rawMax, Math.abs(value));
        }
        const expectedLastY = 12 + 148 -
          ((rawLast + rawMax * 1.08) / (2 * rawMax * 1.08)) * 148;
        const actualLastY = coordinates.at(-1);
        if (coordinates.length !== sampleCount * 2 || !Number.isFinite(actualLastY) ||
            Math.abs(actualLastY - expectedLastY) > 0.1) {
          failures.push(item.path + ": time waveform is not plotting the raw signal separately from the Hann-windowed FFT");
        }
        await lab.locator("[data-vibration-rpm]").fill("2000");
        await lab.locator("[data-vibration-rate]").selectOption("128");
        await lab.locator("[data-vibration-run]").click();
        if (!(await lab.locator("[data-vibration-summary]").innerText()).includes("Nyquist")) {
          failures.push(item.path + ": vibration lab failed to warn when 2× component reaches/exceeds Nyquist");
        }
      }
    }

    if (item.type === "maintenance") {
      const output = english.locator("[data-calc-output]");
      await english.locator('[data-field="scheduled"]').fill("0");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("Enter valid values")) {
        failures.push(item.path + ": calculator accepted a zero scheduled-work count");
      }
      await english.locator('[data-field="scheduled"]').fill("40");
      await english.locator('[data-field="completed"]').fill("41");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("Enter valid values")) {
        failures.push(item.path + ": calculator accepted completed work greater than scheduled work");
      }
      await english.locator('[data-field="completed"]').fill("34");
      await english.locator('[data-field="planned"]').fill("201");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("Enter valid values")) {
        failures.push(item.path + ": calculator accepted planned hours greater than total hours");
      }
    }
    if (item.type === "reliability") {
      const output = english.locator("[data-calc-output]");
      await english.locator('[data-field="mtbf"]').fill("0");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("MTBF > 0")) {
        failures.push(item.path + ": calculator accepted zero MTBF");
      }
      await english.locator('[data-field="mtbf"]').fill("500");
      await english.locator('[data-field="mttr"]').fill("-1");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("MTTR and mission time")) {
        failures.push(item.path + ": calculator accepted negative MTTR");
      }
      await english.locator('[data-field="mttr"]').fill("5");
      await english.locator('[data-field="mission"]').fill("-1");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("MTTR and mission time")) {
        failures.push(item.path + ": calculator accepted negative mission time");
      }
    }
    if (item.type === "condition") {
      await english.locator('[data-field="rpm"]').fill("0");
      await english.locator("[data-calc-run]").click();
      if (!(await english.locator("[data-calc-output]").innerText()).includes("positive RPM")) {
        failures.push(item.path + ": shaft-frequency calculator accepted zero RPM");
      }
    }
    if (item.type === "asset") {
      const output = english.locator("[data-calc-output]");
      await english.locator('[data-field="capex"]').fill("-1");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("non-negative costs")) {
        failures.push(item.path + ": lifecycle calculator accepted a negative capital cost");
      }
      await english.locator('[data-field="capex"]').fill("12000");
      await english.locator('[data-field="years"]').fill("0");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("study period greater than zero")) {
        failures.push(item.path + ": lifecycle calculator accepted a zero study period");
      }
    }
    if (item.type === "safety") {
      const output = english.locator("[data-calc-output]");
      await english.locator('[data-field="likelihood"]').fill("0");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("ratings from 1 to 5")) {
        failures.push(item.path + ": risk calculator accepted a rating below 1");
      }
      await english.locator('[data-field="likelihood"]').fill("4");
      await english.locator('[data-field="severity"]').fill("6");
      await english.locator("[data-calc-run]").click();
      if (!(await output.innerText()).includes("ratings from 1 to 5")) {
        failures.push(item.path + ": risk calculator accepted a rating above 5");
      }
    }
    if (item.type === "research") {
      await english.locator('[data-field="values"]').fill("10.1, 10.2,");
      await english.locator("[data-calc-run]").click();
      if (!(await english.locator("[data-calc-output]").innerText()).includes("Enter at least two finite numeric measurements")) {
        failures.push(item.path + ": calculator accepted an empty measurement field");
      }
    }

    for (const width of [360, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => ({
        width: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth
      }));
      if (dimensions.documentWidth > dimensions.width + 2) {
        failures.push(item.path + ": horizontal overflow at " + width + "px");
      }
    }
  }

  const ethicsResponse = await page.goto(base + "/professional-engineering-practice-ethics-standards.html", { waitUntil: "domcontentloaded" });
  if (!ethicsResponse || !ethicsResponse.ok()) {
    failures.push("Professional ethics page did not load for decision-lab testing");
  } else {
    const labs = page.locator("[data-ethics-lab]");
    if (await labs.count() !== 2) {
      failures.push("Professional ethics page should expose English and Afaan Oromoo decision labs");
    } else {
      const runDecisionLab = async (lab, language) => {
        const feedback = lab.locator("[data-ethics-feedback]");
        const check = lab.locator("[data-ethics-check]");
        if (await feedback.getAttribute("role") !== "status" || await feedback.getAttribute("aria-live") !== "polite") {
          failures.push(language + " ethics lab feedback is not announced accessibly");
        }
        await check.click();
        if (await feedback.getAttribute("data-state") !== "empty") failures.push(language + " ethics lab did not validate an empty choice");
        await lab.locator('input[value="conceal"]').check();
        await check.click();
        if (await feedback.getAttribute("data-state") !== "incorrect" || !(await feedback.innerText()).trim()) {
          failures.push(language + " ethics lab did not reject concealing the risk");
        }
        await lab.locator('input[value="responsible"]').check();
        await check.click();
        const message = await feedback.innerText();
        if (await feedback.getAttribute("data-state") !== "correct" ||
            (language === "en" && !message.includes("Correct")) ||
            (language === "om" && !message.includes("Sirrii"))) {
          failures.push(language + " ethics lab did not accept the evidence-based action");
        }
      };
      await runDecisionLab(labs.first(), "en");
      await page.locator("[data-curriculum-language-toggle]").click();
      if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Ethics decision lab language toggle did not switch to Afaan Oromoo");
      const omLab = page.locator(".curriculum-om [data-ethics-lab]");
      if (await omLab.count() !== 1 || !(await omLab.isVisible())) failures.push("Afaan Oromoo ethics decision lab is missing or hidden");
      else await runDecisionLab(omLab, "om");
    }
  }

  if (failures.length) {
    console.error("Curriculum calculator checks failed:");
    failures.forEach(failure => console.error(" - " + failure));
    process.exitCode = 1;
  } else {
    console.log("Curriculum tool checks passed: eight calculators, bilingual execution, ethics decision lab and four viewport widths per page.");
  }
} finally {
  await browser.close();
}
