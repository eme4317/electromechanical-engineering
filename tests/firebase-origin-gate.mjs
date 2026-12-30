import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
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

try {
  const preview = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const previewRequests = [];
  preview.on("request", request => previewRequests.push(request.url()));
  preview.on("pageerror", error => { throw error; });
  await stubFirebaseSdk(preview);
  await preview.goto(base + "/ai-tutor.html", { waitUntil: "domcontentloaded" });
  await preview.waitForFunction(() => document.querySelector("#authMessage")?.textContent.includes("development preview"));

  assert.equal(await preview.evaluate(() => Boolean(window.__firebaseAppInitialized)), false,
    "preview must not initialize the live Firebase app");
  assert.equal(await preview.evaluate(() => Boolean(window.__firebaseAuthInitialized)), false,
    "preview must not initialize Firebase Authentication");
  assert.equal(await preview.locator("#authFields").isHidden(), true);
  assert.equal(await preview.locator("#signInButton").isHidden(), true);
  assert.equal(await preview.locator("#signUpButton").isHidden(), true);
  assert.equal(await preview.locator("#chatPanel").isHidden(), true);
  assert.equal(previewRequests.some(url => url.includes("identitytoolkit.googleapis.com")), false,
    "preview must not call Firebase Identity Toolkit");

  const production = await browser.newPage({ viewport: { width: 360, height: 800 } });
  production.on("pageerror", error => { throw error; });
  await stubFirebaseSdk(production);
  await production.route("https://electromechanical-engineering.pages.dev/**", async route => {
    const pathname = new URL(route.request().url()).pathname;
    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
    const allowed = new Set(["ai-tutor.html", "ai-tutor-client.mjs", "firebase-auth-client.js", "style.css", "site-footer.js"]);
    if (!allowed.has(relative)) return route.fulfill({ status: 404, body: "Not found" });
    const body = await readFile(join(root, relative));
    const contentType = relative.endsWith(".html") ? "text/html"
      : relative.endsWith(".css") ? "text/css"
      : "text/javascript";
    return route.fulfill({ status: 200, contentType, body });
  });
  await production.goto("https://electromechanical-engineering.pages.dev/ai-tutor.html", { waitUntil: "domcontentloaded" });
  await production.waitForFunction(() => Boolean(window.__firebaseAuthInitialized));
  assert.equal(await production.evaluate(() => Boolean(window.__firebaseAppInitialized)), true,
    "the exact production origin should initialize the configured Firebase app");
  assert.equal(await production.locator("#authFields").isVisible(), true);
  assert.equal(await production.locator("#signInButton").isVisible(), true);
  assert.equal(await production.locator("#signUpButton").isVisible(), true);
  assert.equal(await production.locator("#chatPanel").isHidden(), true,
    "production chat must remain hidden until verified sign-in");

  console.log("Firebase origin-gate tests passed: previews cannot initialize or contact live Firebase; the exact production origin can initialize Firebase while keeping chat behind authentication.");
} finally {
  await browser.close();
}
