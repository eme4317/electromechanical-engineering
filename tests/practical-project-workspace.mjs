import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/Los_Angeles" });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const NativeDate = Date;
    const fixedTime = NativeDate.parse("2026-12-27T00:30:00.000Z");
    class FixedDate extends NativeDate {
      constructor(...args) { super(...(args.length ? args : [fixedTime])); }
      static now() { return fixedTime; }
    }
    window.Date = FixedDate;
  });
  page.on("pageerror", error => failures.push("Page error: " + error.message));
  await page.goto(base + "/practical-projects-lab-reports.html", { waitUntil: "networkidle" });
  if (await page.locator("#reportDate").inputValue() !== "2026-12-26") failures.push("Report default date should use the local calendar date before UTC midnight in Los Angeles");
  if (await page.locator("#languageToggle").getAttribute("aria-pressed") !== "false") failures.push("English language toggle should expose aria-pressed=false initially");
  if (!(await page.locator("#modelPrimary").innerText()).includes("2.00 A")) failures.push("DC project default current is incorrect");
  if (!(await page.locator("#modelSecondary").innerText()).includes("24.00 W")) failures.push("DC project default resistor power is incorrect: " + await page.locator("#modelSecondary").innerText());
  await page.locator("#inputA").fill("24");
  if (!(await page.locator("#modelPrimary").innerText()).includes("4.00 A")) failures.push("DC model did not recalculate current after input change");
  if (!(await page.locator("#modelSecondary").innerText()).includes("96.00 W")) failures.push("DC model did not recalculate resistor power after input change: " + await page.locator("#modelSecondary").innerText());
  await page.locator("#studentName").fill("Learner test");
  await page.locator("#objective").fill("Verify Ohm's law and resistor power.");
  await page.locator("#requirements").fill("Current and power must match the stated ideal equations.");
  await page.locator("#method").fill("Changed the supply voltage while holding resistance constant.");
  await page.locator("#riskControls").fill("Simulation only; isolate any physical supply before wiring and use qualified supervision.");
  await page.locator("#observations").fill("Current increased in proportion to voltage.");
  await page.locator("#conclusion").fill("The ideal model follows Ohm's law.");
  await page.locator("#evidence").fill("Calculated values from V=24 V and R=6 ohm; no physical measurement.");
  await page.locator("#obsLabel").fill("<img src=x onerror=alert(1)>");
  await page.locator("#obsValue").fill("4");
  await page.locator("#obsUnit").fill("A");
  await page.locator("#obsNote").fill("Simulated value");
  await page.locator("#addObservation").click();
  if (await page.locator("#observationRows img").count()) failures.push("Observation label was rendered as executable HTML");
  if (!(await page.locator("#previewObservationTable").innerText()).includes("<img src=x onerror=alert(1)>")) failures.push("Observation label was not preserved as safe text in the report");
  if (!(await page.locator("#previewObjective").innerText()).includes("Verify Ohm's law")) failures.push("Report preview did not include the objective");
  if (!(await page.locator("#previewRequirements").innerText()).includes("stated ideal equations")) failures.push("Report preview did not include requirements and acceptance criteria");
  if (!(await page.locator("#previewRiskControls").innerText()).includes("qualified supervision")) failures.push("Report preview did not include risk controls");
  if (!(await page.locator("#previewEvidence").innerText()).includes("no physical measurement")) failures.push("Report preview did not include evidence records");
  await page.locator("#obsLabel").fill("Unsubmitted observation");
  await page.locator("#obsValue").fill("5");
  await page.locator("#obsUnit").fill("A");
  await page.locator("#obsNote").fill("Draft note");
  const observationRowsBeforeSwitch = await page.locator("#observationRows tr").count();
  await page.locator("button.menu-toggle").click();
  if (await page.locator("button.menu-toggle").getAttribute("aria-expanded") !== "true") failures.push("Mobile navigation did not open before language selection");
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Project workspace did not switch to Afaan Oromoo");
  if (await page.locator("#languageToggle").getAttribute("aria-pressed") !== "true") failures.push("Afaan Oromoo toggle should expose aria-pressed=true");
  if (!(await page.locator("#projectName").innerText()).includes("Qorannoo")) failures.push("Project title did not translate");
  if (!(await page.locator("#previewObjective").innerText()).includes("Verify Ohm's law")) failures.push("Language switching discarded report text");
  if (await page.locator("#requirements").inputValue() !== "Current and power must match the stated ideal equations." || !(await page.locator("#previewRequirements").innerText()).includes("stated ideal equations")) failures.push("Language switching lost project requirements");
  if (await page.locator("#riskControls").inputValue() !== "Simulation only; isolate any physical supply before wiring and use qualified supervision." || !(await page.locator("#previewRiskControls").innerText()).includes("qualified supervision")) failures.push("Language switching lost risk controls");
  if (await page.locator("#evidence").inputValue() !== "Calculated values from V=24 V and R=6 ohm; no physical measurement." || !(await page.locator("#previewEvidence").innerText()).includes("no physical measurement")) failures.push("Language switching lost evidence records");
  if (!(await page.locator("#previewRiskHeading").innerText()).includes("Madaallii balaa")) failures.push("Report headings did not translate to Afaan Oromoo");
  if (!(await page.locator("#previewTitle").innerText()).includes("Gabaasa Pirojektii")) failures.push("Report title did not translate to Afaan Oromoo");
  if (!(await page.locator("#requirements").getAttribute("placeholder")).includes("Ulaagaalee")) failures.push("Requirements placeholder did not translate to Afaan Oromoo");
  if (await page.locator("#inputA").inputValue() !== "24" || !(await page.locator("#modelPrimary").innerText()).includes("4.00 A") || !(await page.locator("#modelSecondary").innerText()).includes("96.00 W")) failures.push("Language switching reset the edited DC model inputs or calculations");
  if (await page.locator("#observationRows tr").count() !== observationRowsBeforeSwitch || !(await page.locator("#previewObservationTable").innerText()).includes("<img src=x onerror=alert(1)>")) failures.push("Language switching lost the saved observation log");
  if (await page.locator("#obsLabel").inputValue() !== "Unsubmitted observation" || await page.locator("#obsValue").inputValue() !== "5" || await page.locator("#obsUnit").inputValue() !== "A" || await page.locator("#obsNote").inputValue() !== "Draft note") failures.push("Language switching lost unsaved observation-entry fields");
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "en" || await page.locator("#languageToggle").getAttribute("aria-pressed") !== "false" || await page.locator("#inputA").inputValue() !== "24" || !(await page.locator("#modelPrimary").innerText()).includes("4.00 A")) failures.push("Switching back to English did not preserve the edited model state");
  if (!(await page.locator("#previewRiskHeading").innerText()).includes("Risk assessment and controls")) failures.push("Report headings did not switch back to English");
  await page.locator("#projectSelect").selectOption("motor");
  if (!(await page.locator("#modelPrimary").innerText()).includes("1500.0 rpm")) failures.push("Motor synchronous-speed calculation is incorrect");
  if (!(await page.locator("#modelSecondary").innerText()).includes("1440.0 rpm")) failures.push("Motor rotor-speed calculation is incorrect");
  await page.locator("#projectSelect").selectOption("hyd");
  if (!(await page.locator("#modelPrimary").innerText()).includes("10.00 kN")) failures.push("Hydraulic cylinder force calculation is incorrect: " + await page.locator("#modelPrimary").innerText() + " / " + await page.locator("#modelSecondary").innerText());
  await page.locator("#resetReport").click();
  if (!(await page.locator("#previewObjective").innerText()).includes("Not entered.")) failures.push("Report reset did not clear the objective");
  for (const id of ["requirements","riskControls","evidence"]) {
    if (await page.locator("#"+id).inputValue() !== "") failures.push("Report reset did not clear "+id);
  }
  for (const id of ["previewRequirements","previewRiskControls","previewEvidence"]) {
    if (!(await page.locator("#"+id).innerText()).includes("Not entered.")) failures.push("Report reset did not clear preview "+id);
  }
  if (await page.locator("#observationRows tr").count() !== 1) failures.push("Report reset did not clear observation rows");
  if (await page.locator("#reportDate").inputValue() !== "2026-12-26") failures.push("Report reset did not restore the local calendar date");
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Horizontal overflow at " + width + "px");
  }
  if (failures.length) {
    console.error("Practical project workspace checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Practical project workspace checks passed: DC/motor/hydraulic calculations, report fields, observation log, safe text rendering, language preservation, reset and four viewport widths.");
  }
} finally {
  await browser.close();
}
