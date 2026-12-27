import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", error => failures.push("Browser error: " + error.message));
  await page.route("**/api/ai-tutor", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      answer: "A vibration study reports a useful fault-detection approach [R1].",
      sources: [
        {
          id: "R1",
          provider: "Crossref",
          title: "Vibration-based induction motor fault diagnosis",
          url: "https://doi.org/10.1234/motor-study",
          publication: "Journal of Engineering",
          year: 2024
        },
        {
          id: "R2",
          provider: "untrusted",
          title: "Unsafe source must not become a link",
          url: "javascript:alert(1)"
        }
      ]
    })
  }));
  await page.goto(base + "/ai-tutor.html", { waitUntil: "domcontentloaded" });
  await page.locator("#question").fill("Explain vibration-based motor fault diagnosis.");
  await page.locator("#sendButton").click();
  await page.locator(".research-sources").waitFor({ state: "visible", timeout: 5000 });

  const rendered = await page.locator(".research-sources").evaluate(node => ({
    heading: node.querySelector("h2")?.textContent,
    links: [...node.querySelectorAll("a")].map(link => ({
      text: link.textContent,
      href: link.href,
      rel: link.rel,
      target: link.target
    }))
  }));
  if (rendered.heading !== "Research sources") failures.push("Research source heading is missing or incorrect.");
  if (rendered.links.length !== 1) failures.push("Only safe HTTPS research references should be rendered.");
  if (rendered.links[0]?.href !== "https://doi.org/10.1234/motor-study") failures.push("Research reference URL changed unexpectedly.");
  if (!rendered.links[0]?.rel.includes("noopener") || !rendered.links[0]?.rel.includes("noreferrer")) failures.push("External source links must use noopener noreferrer.");
  if (rendered.links[0]?.target !== "_blank") failures.push("Research references should open separately.");

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  if (dimensions.content > dimensions.viewport) failures.push("Research source cards cause horizontal overflow on a 390px viewport.");
} finally {
  await browser.close();
}

if (failures.length) {
  console.error("EME AI Tutor research UI checks failed:");
  for (const failure of failures) console.error(" - " + failure);
  process.exit(1);
}
console.log("EME AI Tutor research UI checks passed.");
