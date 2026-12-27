import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => failures.push("Page error: " + error.message));
  await page.goto(base + "/practical-projects-lab-reports.html", { waitUntil: "networkidle" });
  if (!(await page.locator("#modelPrimary").innerText()).includes("2.00 A")) failures.push("DC project default current is incorrect");
  if (!(await page.locator("#modelSecondary").innerText()).includes("24.00 W")) failures.push("DC project default resistor power is incorrect: " + await page.locator("#modelSecondary").innerText());
  await page.locator("#inputA").fill("24");
  if (!(await page.locator("#modelPrimary").innerText()).includes("4.00 A")) failures.push("DC model did not recalculate current after input change");
  if (!(await page.locator("#modelSecondary").innerText()).includes("96.00 W")) failures.push("DC model did not recalculate resistor power after input change: " + await page.locator("#modelSecondary").innerText());
  await page.locator("#studentName").fill("Learner test");
  await page.locator("#objective").fill("Verify Ohm's law and resistor power.");
  await page.locator("#method").fill("Changed the supply voltage while holding resistance constant.");
  await page.locator("#observations").fill("Current increased in proportion to voltage.");
  await page.locator("#conclusion").fill("The ideal model follows Ohm's law.");
  await page.locator("#obsLabel").fill("<img src=x onerror=alert(1)>");
  await page.locator("#obsValue").fill("4");
  await page.locator("#obsUnit").fill("A");
  await page.locator("#obsNote").fill("Simulated value");
  await page.locator("#addObservation").click();
  if (await page.locator("#observationRows img").count()) failures.push("Observation label was rendered as executable HTML");
  if (!(await page.locator("#previewObservationTable").innerText()).includes("<img src=x onerror=alert(1)>")) failures.push("Observation label was not preserved as safe text in the report");
  if (!(await page.locator("#previewObjective").innerText()).includes("Verify Ohm's law")) failures.push("Report preview did not include the objective");
  await page.locator("button.menu-toggle").click();
  if (await page.locator("button.menu-toggle").getAttribute("aria-expanded") !== "true") failures.push("Mobile navigation did not open before language selection");
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Project workspace did not switch to Afaan Oromoo");
  if (!(await page.locator("#projectName").innerText()).includes("Qorannoo")) failures.push("Project title did not translate");
  if (!(await page.locator("#previewObjective").innerText()).includes("Verify Ohm's law")) failures.push("Language switching discarded report text");
  await page.locator("#projectSelect").selectOption("motor");
  if (!(await page.locator("#modelPrimary").innerText()).includes("1500.0 rpm")) failures.push("Motor synchronous-speed calculation is incorrect");
  if (!(await page.locator("#modelSecondary").innerText()).includes("1440.0 rpm")) failures.push("Motor rotor-speed calculation is incorrect");
  await page.locator("#projectSelect").selectOption("hyd");
  if (!(await page.locator("#modelPrimary").innerText()).includes("100.00 kN")) failures.push("Hydraulic cylinder force calculation is incorrect: " + await page.locator("#modelPrimary").innerText() + " / " + await page.locator("#modelSecondary").innerText());
  await page.locator("#resetReport").click();
  if (!(await page.locator("#previewObjective").innerText()).includes("Hin galfamne")) failures.push("Report reset did not clear the objective");
  if (await page.locator("#observationRows tr").count() !== 1) failures.push("Report reset did not clear observation rows");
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
