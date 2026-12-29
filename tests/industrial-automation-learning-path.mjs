import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => failures.push("Page error: " + error.message));
  await page.addInitScript(() => localStorage.setItem("eme-language", "en"));
  const response = await page.goto(base + "/industrial-automation-engineering-learning-path.html", { waitUntil: "networkidle" });
  if (!response || response.status() !== 200) failures.push("Automation learning path did not return HTTP 200");
  if (await page.locator("h1").count() !== 1) failures.push("Expected one main page heading");
  if (await page.locator(".unit").count() !== 8) failures.push("Expected eight ordered automation learning units");
  const required = [
    "plc-conveyor-automation-design.html",
    "industrial-instrumentation-sensors.html",
    "control-systems-modelling-pid.html",
    "industrial-robotics-kinematics.html",
    "embedded-systems-microcontrollers.html",
    "industrial-communication-networks.html",
    "practical-projects-lab-reports.html"
  ];
  for (const href of required) {
    if (await page.locator('a[href="' + href + '"]').count() < 1) failures.push("Missing required learning resource link: " + href);
  }
  if (!(await page.locator(".safety").innerText()).includes("Never connect")) failures.push("Industrial safety boundary is missing");
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Afaan Oromoo switch did not update document language");
  if (!(await page.locator("h1").innerText()).includes("Karaa Barnootaa")) failures.push("Main heading did not translate into Afaan Oromoo");
  if (!(await page.locator(".unit .tag").first().textContent()).trim().startsWith("Kutaa 1")) failures.push("Unit labels did not translate into Afaan Oromoo");
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "en") failures.push("English switch did not restore document language");
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Horizontal overflow at " + width + "px");
  }
  const broken = await page.locator('a[href$=".html"]').evaluateAll(links => links.filter(a => !a.getAttribute("href") || a.getAttribute("href").startsWith("javascript:")).length);
  if (broken) failures.push("Unsafe or empty local lesson links found");
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("Industrial automation learning path browser checks passed.");
