import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push("Virtual lab JavaScript error: " + error.message));
  const response = await page.goto(base + "/virtual-engineering-laboratory.html", { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) throw new Error("Virtual engineering laboratory page did not load");

  const setRange = async (id, value) => page.locator("#" + id).evaluate((el, next) => {
    el.value = String(next);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);

  if (await page.locator("#dcCurrent").innerText() !== "2.00 A" ||
      await page.locator("#dcPower").innerText() !== "24.0 W") {
    failures.push("DC lab default result is incorrect for 12 V and 6 ohms");
  }
  await setRange("dcVoltage", 24);
  await setRange("dcResistance", 12);
  if (await page.locator("#dcCurrent").innerText() !== "2.00 A" ||
      await page.locator("#dcPower").innerText() !== "48.0 W" ||
      await page.locator("#dcVoltageValue").innerText() !== "24 V" ||
      await page.locator("#dcResistanceValue").innerText() !== "12 Ω") {
    failures.push("DC lab did not recalculate current and power after slider changes");
  }
  await setRange("dcVoltage", 48);
  await setRange("dcResistance", 1);
  if (await page.locator("#dcCurrent").innerText() !== "48.00 A" ||
      await page.locator("#dcPower").innerText() !== "2304.0 W") {
    failures.push("DC lab upper-bound calculation is incorrect");
  }

  if (await page.locator("#syncSpeed").innerText() !== "1500 rpm" ||
      await page.locator("#rotorSpeed").innerText() !== "1440.0 rpm") {
    failures.push("Induction motor default speed/slip result is incorrect: sync=" + await page.locator("#syncSpeed").innerText() + ", rotor=" + await page.locator("#rotorSpeed").innerText());
  }
  await setRange("poles", 6);
  await setRange("slip", 12);
  if (await page.locator("#syncSpeed").innerText() !== "1000 rpm" ||
      await page.locator("#rotorSpeed").innerText() !== "880.0 rpm") {
    failures.push("Induction motor did not recalculate synchronous and rotor speed");
  }
  await setRange("frequency", 10);
  await setRange("poles", 12);
  await setRange("slip", 0);
  if (await page.locator("#syncSpeed").innerText() !== "100 rpm" ||
      await page.locator("#rotorSpeed").innerText() !== "100.0 rpm") {
    failures.push("Induction motor lower-frequency / zero-slip boundary is incorrect");
  }

  if (await page.locator("#hydForce").innerText() !== "10.00 kN" ||
      await page.locator("#hydNewtons").innerText() !== "10,000 N") {
    failures.push("Hydraulic cylinder default force result is incorrect");
  }
  await setRange("pressure", 200);
  await setRange("area", 100);
  if (await page.locator("#hydForce").innerText() !== "200.00 kN" ||
      await page.locator("#hydNewtons").innerText() !== "200,000 N") {
    failures.push("Hydraulic cylinder upper-bound force result is incorrect: force=" + await page.locator("#hydForce").innerText() + ", newtons=" + await page.locator("#hydNewtons").innerText());
  }
  await setRange("pressure", 1);
  await setRange("area", 1);
  if (await page.locator("#hydForce").innerText() !== "0.01 kN" ||
      await page.locator("#hydNewtons").innerText() !== "10 N") {
    failures.push("Hydraulic cylinder lower-bound force or unit conversion is incorrect");
  }

  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      await page.locator("#dcCurrent").innerText() !== "48.00 A" ||
      await page.locator("#syncSpeed").innerText() !== "100 rpm" ||
      await page.locator("#hydNewtons").innerText() !== "10 N" ||
      !(await page.locator(".safety").innerText()).includes("Daangaa nageenyaa")) {
    failures.push("Virtual lab results or safety boundary did not survive Afaan Oromoo switch");
  }
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "en" ||
      await page.locator("#hydForce").innerText() !== "0.01 kN") {
    failures.push("Virtual lab did not return to English while retaining model values");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Virtual laboratory has horizontal overflow at " + width + "px");
  }

  if (failures.length) {
    console.error("Virtual laboratory checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Virtual laboratory checks passed: DC, induction motor and hydraulic models, edge cases, bilingual state and four viewport widths.");
  }
} finally {
  await browser.close();
}
