import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push("Calculator JavaScript error: " + error.message));
  const response = await page.goto(base + "/engineering-calculators.html", { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) throw new Error("Engineering calculators page did not load");

  await page.locator("#powerButton").click();
  if (!(await page.locator("#powerResult").innerText()).includes("5.889 kW") ||
      !(await page.locator("#powerResult").innerText()).includes("P = √3 × 400 V × 10 A × 0.85 ÷ 1000")) {
    failures.push("Three-phase power calculator result or worked substitution is incorrect");
  }

  await page.locator("#motorButton").click();
  if (!(await page.locator("#motorResult").innerText()).includes("10.76 A") ||
      !(await page.locator("#motorResult").innerText()).includes("I = (5500 W)")) {
    failures.push("Motor current calculator result or worked substitution is incorrect");
  }

  await page.locator("#torqueButton").click();
  if (!(await page.locator("#torqueResult").innerText()).includes("36.22 N·m") ||
      !(await page.locator("#torqueResult").innerText()).includes("T = 9550 × 5.5 kW ÷ 1450 rpm")) {
    failures.push("Shaft torque calculator result or worked substitution is incorrect");
  }

  await page.locator("#speedButton").click();
  if (!(await page.locator("#speedResult").innerText()).includes("1500 rpm") ||
      !(await page.locator("#speedResult").innerText()).includes("Ns = 120 × 50 Hz ÷ 4 poles")) {
    failures.push("Synchronous speed calculator result or worked substitution is incorrect");
  }

  await page.locator("#language").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      !(await page.locator("#powerResult").innerText()).includes("Humni dhugaa") ||
      !(await page.locator("#powerResult").innerText()).includes("5.889 kW") ||
      !(await page.locator("#motorResult").innerText()).includes("10.76 A") ||
      !(await page.locator("#torqueResult").innerText()).includes("36.22 N·m") ||
      !(await page.locator("#speedResult").innerText()).includes("1500 rpm")) {
    failures.push("Calculator results were lost or not translated when switching to Afaan Oromoo");
  }

  await page.locator("#language").click();
  if (await page.locator("html").getAttribute("lang") !== "en" ||
      !(await page.locator("#powerResult").innerText()).includes("Estimated real power")) {
    failures.push("Calculator results did not return to English when switching language back");
  }

  await page.locator("#pf").fill("1.2");
  await page.locator("#powerButton").click();
  if (!(await page.locator("#powerResult").innerText()).includes("Power factor must be between 0.01 and 1")) {
    failures.push("Power calculator did not reject a power factor above 1");
  }
  await page.locator("#language").click();
  if (!(await page.locator("#powerResult").innerText()).includes("PF 0.01 hanga 1")) {
    failures.push("Invalid calculator result did not update in Afaan Oromoo: " + await page.locator("#powerResult").innerText());
  }
  await page.locator("#language").click();

  await page.locator("#torqueSpeed").fill("0");
  await page.locator("#torqueButton").click();
  if (!(await page.locator("#torqueResult").innerText()).includes("Enter valid positive power and speed")) {
    failures.push("Torque calculator did not reject zero shaft speed");
  }

  await page.locator("#frequency").fill("0");
  await page.locator("#speedButton").click();
  if (!(await page.locator("#speedResult").innerText()).includes("frequency")) {
    failures.push("Synchronous speed calculator did not reject zero frequency");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Engineering calculators have horizontal overflow at " + width + "px");
  }

  if (failures.length) {
    console.error("Engineering calculator checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Engineering calculator checks passed: four worked calculations, bilingual result preservation, invalid inputs and four viewport widths.");
  }
} finally {
  await browser.close();
}
