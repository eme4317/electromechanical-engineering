import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const axeSource = require("axe-core").source;
const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const paths = [
  "/", "/learning-system.html", "/learning-library.html",
  "/level-1-engineering-foundations.html", "/level-2-advanced-electrical-engineering.html",
  "/level-3-advanced-mechanical-engineering.html", "/level-4-electronics-instrumentation-control.html",
  "/level-5-industrial-automation-robotics-embedded.html", "/level-6-electromechanical-design-simulation.html",
  "/level-7-maintenance-reliability.html", "/level-8-research-professional-practice.html",
  "/electrical-engineering-learning-path.html",
  "/electronics-engineering-learning-path.html", "/mechanical-engineering-learning-path.html",
  "/industrial-automation.html", "/maintenance-reliability.html", "/design-simulation.html",
  "/safety-practice.html", "/contact.html",
  "/industrial-safety-risk-assessment-permit-to-work.html", "/ai-tutor.html"
];
const violations = [];
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage();
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      // Start every page in English so the Oromo toggle is exercised exactly once.
      await page.evaluate(() => localStorage.removeItem("eme-language"));
      const response = await page.goto(base + path, { waitUntil: "domcontentloaded" });
      if (!response || !response.ok()) {
        violations.push({ page: path, id: "page-load", impact: "critical", description: "Page did not load for accessibility audit." });
        continue;
      }
      await page.addScriptTag({ content: axeSource });
      const result = await page.evaluate(async () => window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]
        }
      }));
      for (const item of result.violations) {
        violations.push({
          page: path,
          viewport: width,
          id: item.id,
          impact: item.impact || "unknown",
          description: item.help,
          helpUrl: item.helpUrl,
          nodes: item.nodes.slice(0, 8).map(node => ({
            target: node.target,
            summary: node.failureSummary?.slice(0, 500)
          }))
        });
      }

      // Also scan the visible Afaan Oromoo state on all eight curriculum levels.
      if (/^\/level-[1-8]-/.test(path)) {
        const toggle = page.locator("[data-curriculum-language-toggle]");
        if (await toggle.count() !== 1) {
          violations.push({ page: path, language: "om", viewport: width, id: "language-toggle", impact: "critical", description: "Curriculum language toggle is missing or duplicated." });
        } else {
          await toggle.click();
          const languageState = await page.evaluate(() => ({
            lang: document.documentElement.lang,
            oromoVisible: !!document.querySelector(".curriculum-om") && !document.querySelector(".curriculum-om").hidden,
            englishHidden: !!document.querySelector(".curriculum-english") && document.querySelector(".curriculum-english").hidden
          }));
          if (languageState.lang !== "om" || !languageState.oromoVisible || !languageState.englishHidden) {
            violations.push({ page: path, language: "om", viewport: width, id: "language-state", impact: "critical", description: "Afaan Oromoo curriculum state did not expose the Oromo section correctly." });
          } else {
            const oromoResult = await page.evaluate(async () => window.axe.run(document, {
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }
            }));
            for (const item of oromoResult.violations) {
              violations.push({
                page: path,
                language: "om",
                viewport: width,
                id: item.id,
                impact: item.impact || "unknown",
                description: item.help,
                helpUrl: item.helpUrl,
                nodes: item.nodes.slice(0, 8).map(node => ({
                  target: node.target,
                  summary: node.failureSummary?.slice(0, 500)
                }))
              });
            }
          }
        }
      }
    }
  }
} finally {
  await browser.close();
}

const grouped = new Map();
for (const item of violations) {
  const key = item.page + "|" + (item.language || "en") + "|" + item.id;
  if (!grouped.has(key)) grouped.set(key, { ...item, occurrences: 0, affected: [] });
  const entry = grouped.get(key);
  entry.occurrences += 1;
  if (item.viewport) entry.affected.push(item.viewport);
}
const report = [...grouped.values()];
for (const item of report) {
  console.log(JSON.stringify(item));
}
const blocking = report.filter(item => ["critical", "serious"].includes(item.impact));
console.log("Accessibility audit summary: " + report.length + " page/rule groups; " + blocking.length + " critical/serious groups.");
if (blocking.length) process.exitCode = 1;
