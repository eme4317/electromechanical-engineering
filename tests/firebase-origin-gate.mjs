import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const productionOrigin = "https://electromechanical-engineering.pages.dev";
const root = fileURLToPath(new URL("../", import.meta.url));
const browser = await chromium.launch({ headless: true });

const firebaseAppStub = `
  export function initializeApp() {
    window.__firebaseAppInitialized = true;
    return {};
  }
`;
const firebaseAuthStub = `
  export function getAuth() {
    window.__firebaseAuthInitialized = true;
    return { currentUser: null };
  }
  export function onAuthStateChanged(_auth, callback) {
    queueMicrotask(() => callback(null));
    return () => {};
  }
  export async function createUserWithEmailAndPassword() { throw new Error("not used"); }
  export async function signInWithEmailAndPassword() { throw new Error("not used"); }
  export async function signOut() {}
  export async function sendEmailVerification() {}
  export async function reload() {}
`;

async function stubFirebaseSdk(page) {
  await page.route("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js", route =>
    route.fulfill({ status: 200, contentType: "text/javascript", body: firebaseAppStub }));
  await page.route("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js", route =>
    route.fulfill({ status: 200, contentType: "text/javascript", body: firebaseAuthStub }));
}

async function routeProductionAssets(page, enableReleaseSwitch = false) {
  await page.route(productionOrigin + "/**", async route => {
    const pathname = new URL(route.request().url()).pathname;
    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
    const allowed = new Set(["ai-tutor.html", "ai-tutor-client.mjs", "firebase-auth-client.js", "style.css", "site-footer.js"]);
    if (!allowed.has(relative)) return route.fulfill({ status: 404, body: "Not found" });
    let body = await readFile(join(root, relative));
    if (relative === "firebase-auth-client.js" && enableReleaseSwitch) {
      const source = body.toString();
      const enabled = source.replace(
        "const FIREBASE_AUTH_RELEASE_ENABLED = false;",
        "const FIREBASE_AUTH_RELEASE_ENABLED = true;"
      );
      assert.notEqual(enabled, source, "test fixture must find the explicit release switch");
      body = Buffer.from(enabled);
    }
    const contentType = relative.endsWith(".html") ? "text/html"
      : relative.endsWith(".css") ? "text/css"
      : "text/javascript";
    return route.fulfill({ status: 200, contentType, body });
  });
}

try {
  const preview = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const previewRequests = [];
  preview.on("request", request => previewRequests.push(request.url()));
  await stubFirebaseSdk(preview);
  await preview.goto(base + "/ai-tutor.html", { waitUntil: "domcontentloaded" });
  await preview.waitForFunction(() => document.querySelector("#authMessage")?.textContent.includes("development preview"));

  assert.equal(await preview.evaluate(() => Boolean(window.__firebaseAppInitialized)), false,
    "preview must not initialize the live Firebase app");
  assert.equal(await preview.evaluate(() => Boolean(window.__firebaseAuthInitialized)), false,
    "preview must not initialize Firebase Authentication");
  assert.equal(previewRequests.some(url => url.includes("www.gstatic.com/firebasejs/")),
    false, "ordinary preview must make zero Firebase SDK network requests");
  assert.equal(await preview.locator("#authFields").isHidden(), true);
  assert.equal(await preview.locator("#signInButton").isHidden(), true);
  assert.equal(await preview.locator("#signUpButton").isHidden(), true);
  assert.equal(await preview.locator("#chatPanel").isHidden(), true);
  assert.equal(previewRequests.some(url => url.includes("identitytoolkit.googleapis.com")), false,
    "preview must not call Firebase Identity Toolkit");

  const approvedPreview = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await stubFirebaseSdk(approvedPreview);
  await approvedPreview.route("https://ai-tutor-isolated.electromechanical-engineering.pages.dev/**", async route => {
    const pathname = new URL(route.request().url()).pathname;
    const relative = pathname === "/" ? "index.html" : pathname.slice(1);
    const allowed = new Set(["ai-tutor.html", "ai-tutor-client.mjs", "firebase-auth-client.js", "style.css", "site-footer.js"]);
    if (!allowed.has(relative)) return route.fulfill({ status: 404, body: "Not found" });
    const body = await readFile(join(root, relative));
    const contentType = relative.endsWith(".html") ? "text/html"
      : relative.endsWith(".css") ? "text/css"
      : "text/javascript";
    return route.fulfill({ status: 200, contentType, body });
  });
  await approvedPreview.goto("https://ai-tutor-isolated.electromechanical-engineering.pages.dev/ai-tutor.html", { waitUntil: "domcontentloaded" });
  await approvedPreview.waitForFunction(() => Boolean(window.__firebaseAuthInitialized));
  assert.equal(await approvedPreview.evaluate(() => Boolean(window.__firebaseAppInitialized)), true,
    "only the explicitly approved PR branch alias may initialize Firebase for preview testing");
  assert.equal(await approvedPreview.locator("#authFields").isVisible(), true);
  assert.equal(await approvedPreview.locator("#signInButton").isVisible(), true);
  assert.equal(await approvedPreview.locator("#signUpButton").isHidden(), true,
    "public preview must not expose account creation");
  assert.equal(await approvedPreview.locator("#chatPanel").isHidden(), true,
    "preview chat must remain hidden until verified sign-in");

  const productionDisabled = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const productionDisabledRequests = [];
  productionDisabled.on("request", request => productionDisabledRequests.push(request.url()));
  await stubFirebaseSdk(productionDisabled);
  await routeProductionAssets(productionDisabled, false);
  await productionDisabled.goto(productionOrigin + "/ai-tutor.html", { waitUntil: "domcontentloaded" });
  await productionDisabled.waitForFunction(() => document.querySelector("#authMessage")?.textContent.includes("not activated yet"));
  assert.equal(await productionDisabled.evaluate(() => Boolean(window.__firebaseAppInitialized)), false,
    "production must remain Firebase-disabled until the release switch is explicitly enabled");
  assert.equal(productionDisabledRequests.some(url => url.includes("www.gstatic.com/firebasejs/")),
    false, "disabled production must make zero Firebase SDK network requests");
  assert.equal(await productionDisabled.locator("#authFields").isHidden(), true);
  assert.equal(await productionDisabled.locator("#signInButton").isHidden(), true);
  assert.equal(await productionDisabled.locator("#signUpButton").isHidden(), true);

  const productionEnabled = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await stubFirebaseSdk(productionEnabled);
  await routeProductionAssets(productionEnabled, true);
  await productionEnabled.goto(productionOrigin + "/ai-tutor.html", { waitUntil: "domcontentloaded" });
  await productionEnabled.waitForFunction(() => Boolean(window.__firebaseAuthInitialized));
  assert.equal(await productionEnabled.evaluate(() => Boolean(window.__firebaseAppInitialized)), true,
    "the exact production origin should initialize Firebase only after the release switch is enabled");
  assert.equal(await productionEnabled.locator("#authFields").isVisible(), true);
  assert.equal(await productionEnabled.locator("#signInButton").isVisible(), true);
  assert.equal(await productionEnabled.locator("#signUpButton").isVisible(), true,
    "account creation is available only after the explicit production release switch");
  assert.equal(await productionEnabled.locator("#chatPanel").isHidden(), true,
    "production chat must remain hidden until verified sign-in");

  console.log("Firebase release-gate tests passed: ordinary previews and production remain disconnected; only the exact approved PR branch alias can initialize Firebase for preview testing.");
} finally {
  await browser.close();
}
