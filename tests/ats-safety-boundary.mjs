import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem("eme-language", "en"));
  page.on("pageerror", error => failures.push("ATS lesson JavaScript error: " + error.message));
  const response = await page.goto(base + "/arduino-ats-project.html", { waitUntil: "domcontentloaded" });
  if (!response?.ok()) throw new Error("ATS lesson did not load");

  const duplicateIds = await page.locator("[id]").evaluateAll(nodes => {
    const seen = new Set();
    const duplicates = new Set();
    for (const node of nodes) {
      if (seen.has(node.id)) duplicates.add(node.id);
      seen.add(node.id);
    }
    return [...duplicates];
  });
  if (duplicateIds.length) failures.push("ATS page contains duplicate IDs: " + duplicateIds.join(", "));

  const qualification = page.locator("#source-qualification");
  const sequence = await qualification.innerText();
  for (const phrase of [
    "phase sequence", "under-voltage", "over-voltage", "frequency",
    "Prove open", "Dead time", "auxiliary feedback", "timeout",
    "latch a fault", "break-before-make"
  ]) {
    if (!sequence.toLowerCase().includes(phrase.toLowerCase())) {
      failures.push("ATS source-qualification sequence is missing: " + phrase);
    }
  }

  const safety = page.locator("#safety");
  const safetyText = await safety.innerText();
  for (const phrase of [
    "DANGER", "circuit breakers", "isolated voltage-sensing",
    "electrical and mechanical contactor interlocking",
    "lockout/tagout", "qualified personnel",
    "Do not rely on Arduino software as the only protection",
    "independent, correctly engineered hardware interlock",
    "welded contacts", "neutral must be switched",
    "Do not parallel utility and generator sources"
  ]) {
    if (!safetyText.toLowerCase().includes(phrase.toLowerCase())) {
      failures.push("ATS safety boundary is missing: " + phrase);
    }
  }

  const wholePage = await page.locator("body").innerText();
  for (const phrase of [
    "A simulation pass does not prove electrical protection",
    "does not establish that a complete physical ATS prototype was built and tested",
    "Arduino must not be connected directly to three-phase mains"
  ]) {
    if (!wholePage.toLowerCase().includes(phrase.toLowerCase())) {
      failures.push("ATS educational limitation is missing: " + phrase);
    }
  }

  await page.locator("#oromoBtn").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      await page.locator("#oromoBtn").getAttribute("aria-pressed") !== "true" ||
      !(await page.locator("#safety .om").first().isVisible())) {
    failures.push("ATS Afaan Oromoo safety content did not activate correctly");
  }
  await page.locator("#englishBtn").click();
  if (await page.locator("html").getAttribute("lang") !== "en" ||
      await page.locator("#englishBtn").getAttribute("aria-pressed") !== "true" ||
      !(await page.locator("#safety .en").first().isVisible())) {
    failures.push("ATS English safety content did not restore correctly");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) {
      failures.push("ATS page has horizontal overflow at " + width + "px");
    }
  }

  if (failures.length) {
    console.error("ATS safety-boundary checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("ATS safety-boundary checks passed: source qualification, break-before-make sequence, feedback/fault handling, electrical safety requirements, simulation-only limitations, bilingual safety content, unique IDs and four viewport widths.");
  }
} finally {
  await browser.close();
}
