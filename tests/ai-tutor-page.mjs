import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const failures = [];
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 820 } });
  page.on("pageerror", error => failures.push("AI Tutor browser error: " + error.message));
  await page.route("**/api/ai/config", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ siteKey: "test-site-key" }) }));
  await page.route("https://challenges.cloudflare.com/turnstile/v0/api.js**", route => route.fulfill({ status: 200, contentType: "application/javascript", body: "window.turnstile={render:function(el,opts){setTimeout(function(){opts.callback('test-turnstile-token');},0);return 'test-widget';},reset:function(){}};" }));
  await page.goto(base + "/ai-tutor.html", { waitUntil: "domcontentloaded" });
  if (!(await page.title()).includes("EME AI Tutor")) failures.push("AI Tutor page title is missing.");
  if (!(await page.locator("#chatForm").count())) failures.push("AI Tutor chat form did not render.");

  await page.locator("#language").click();
  await page.waitForFunction(() => document.documentElement.lang === "om");
  if (!(await page.locator(".ai-intro h1").innerText()).includes("Gorsaa AI")) failures.push("Afaan Oromoo heading did not appear.");
  if (!(await page.locator("label[for=questionInput]").innerText()).includes("Gaaffii kee")) failures.push("Afaan Oromoo form label did not update.");
  if (!(await page.locator("#questionInput").getAttribute("placeholder")).includes("Gaaffii injinariingii")) failures.push("Afaan Oromoo input placeholder did not update.");

  await page.locator("#language").click();
  await page.waitForFunction(() => document.documentElement.lang === "en");
  if (!(await page.locator("#questionInput").getAttribute("placeholder")).includes("Ask an engineering question")) failures.push("English input placeholder did not restore.");
  await page.locator("[data-prompt-en]").first().click();
  if (!(await page.locator("#questionInput").inputValue()).includes("three-phase induction motor")) failures.push("Suggested question did not populate the composer.");

  await page.route("**/api/ai/chat", async route => {
    const submitted = route.request().postDataJSON();
    if (submitted.turnstileToken !== "test-turnstile-token") failures.push("AI Tutor did not submit the verified Turnstile token.");
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ answer: "A three-phase induction motor creates a rotating magnetic field. <script>not executable</script>" })
    });
  });
  await page.locator("#turnstileWidget").waitFor({ state: "visible" });
  await page.waitForFunction(() => document.querySelector("#turnstileWidget")?.getAttribute("data-verified") === "true");
  await page.locator("#questionInput").fill("Explain a three-phase induction motor.");
  await page.locator("#sendButton").click();
  await page.getByText("A three-phase induction motor creates a rotating magnetic field.", { exact: false }).waitFor();
  if (await page.locator(".ai-messages script").count()) failures.push("AI response was interpreted as executable HTML.");
  if (!(await page.locator("#serviceDot").getAttribute("class")).includes("ready")) failures.push("AI ready state did not update after a successful response.");

  await page.locator("#clearChat").click();
  if (await page.locator(".ai-message").count() !== 1) failures.push("New chat did not clear the previous conversation.");

  const layout = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  if (layout.page > layout.viewport + 2 || layout.body > layout.viewport + 2) failures.push("AI Tutor mobile layout overflows horizontally: " + JSON.stringify(layout));

  await page.setViewportSize({ width: 1280, height: 900 });
  const desktop = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
  if (desktop.page > desktop.viewport + 2) failures.push("AI Tutor desktop layout overflows horizontally: " + JSON.stringify(desktop));
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("EME AI Tutor page, language, chat, safe rendering and responsive checks passed.");
