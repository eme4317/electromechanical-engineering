import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const failures = [];

try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  let capturedAuthorization = null;
  let capturedAuthCheckAuthorization = null;
  let authCheckCalls = 0;
  let capturedMessages = null;

  page.on("pageerror", error => failures.push("Browser error: " + error.message));

  await page.route("**/firebase-auth-client.js", route => route.fulfill({
    status: 200,
    contentType: "text/javascript",
    body: `
      export const auth = { currentUser: null };
      export const allowAccountCreation = true;
      let listener = () => {};
      export function onAuthStateChanged(_auth, callback) {
        listener = callback;
        queueMicrotask(() => callback(auth.currentUser));
        return () => {};
      }
      export async function signInWithEmailAndPassword(_auth, email) {
        const user = {
          email,
          emailVerified: !email.startsWith("unverified") && !email.startsWith("verify-now"),
          getIdToken: async () => "synthetic-firebase-id-token"
        };
        auth.currentUser = user;
        return { user };
      }
      export async function createUserWithEmailAndPassword(_auth, email) {
        const user = { email, emailVerified: false, getIdToken: async () => "synthetic-firebase-id-token" };
        auth.currentUser = user;
        return { user };
      }
      export async function sendEmailVerification() {
        window.__verificationEmails = (window.__verificationEmails || 0) + 1;
      }
      export async function reload(user) {
        if (user.email === "verify-now@example.com") {
          window.__verifyNowReloads = (window.__verifyNowReloads || 0) + 1;
          if (window.__verifyNowReloads >= 2) user.emailVerified = true;
        }
      }
      export async function signOut() { auth.currentUser = null; listener(null); }
    `
  }));

  await page.route("**/api/ai-tutor/auth-check", async route => {
    authCheckCalls++;
    capturedAuthCheckAuthorization = route.request().headers()["authorization"] || null;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ verified: true })
    });
  });

  await page.route("**/api/ai-tutor", async route => {
    capturedAuthorization = route.request().headers()["authorization"] || null;
    const payload = route.request().postDataJSON();
    capturedMessages = payload.messages;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ answer: "A transformer transfers energy by electromagnetic induction." })
    });
  });

  await page.goto(base + "/ai-tutor.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#signInButton");

  if (!(await page.locator("#authPanel").isVisible())) failures.push("Firebase sign-in panel is not visible");
  if (!(await page.locator("#chatPanel").isHidden())) failures.push("Chat must remain hidden before sign-in");

  await page.locator("#authEmail").fill("unverified@example.com");
  await page.locator("#authPassword").fill("synthetic-password");
  await page.locator("#signInButton").click();
  await page.waitForTimeout(50);
  if (!(await page.locator("#chatPanel").isHidden())) failures.push("Unverified account was allowed to open the Tutor");
  if (!(await page.locator("#resendButton").isVisible())) failures.push("Unverified account cannot request a verification email");

  await page.locator("#resendButton").click();
  if (await page.evaluate(() => window.__verificationEmails || 0) !== 1) failures.push("Resend verification email action did not run");

  await page.locator("#signOutButton").click();
  await page.locator("#authEmail").fill("verify-now@example.com");
  await page.locator("#authPassword").fill("synthetic-password");
  await page.locator("#signInButton").click();
  await page.locator("#refreshVerificationButton").click();
  await page.waitForSelector("#chatPanel:not([hidden])");
  await page.locator("#signOutButton").click();

  await page.locator("#authEmail").fill("new-learner@example.com");
  await page.locator("#authPassword").fill("synthetic-password");
  await page.locator("#signUpButton").click();
  await page.waitForSelector("#resendButton:not([hidden])");
  if (await page.evaluate(() => window.__verificationEmails || 0) !== 2) failures.push("New account did not send a verification email");
  await page.locator("#signOutButton").click();

  await page.locator("#authEmail").fill("learner@example.com");
  await page.locator("#authPassword").fill("synthetic-password");
  await page.locator("#signInButton").click();
  await page.waitForSelector("#chatPanel:not([hidden])");

  await page.locator("#question").fill("Explain a transformer.");
  await page.locator("#sendButton").click();
  await page.waitForFunction(() => document.querySelector("#messages").innerText.includes("electromagnetic induction"));

  if (authCheckCalls < 1) failures.push("Verified sign-in did not call the server-side Firebase auth-check endpoint");
  if (capturedAuthCheckAuthorization !== "Bearer synthetic-firebase-id-token") failures.push("Server-side auth-check did not receive the Firebase bearer token");
  if (capturedAuthorization !== "Bearer synthetic-firebase-id-token") failures.push("AI request did not include the Firebase bearer token");
  if (!Array.isArray(capturedMessages) || capturedMessages.length !== 1 || capturedMessages[0].role !== "user") {
    failures.push("AI request did not contain the expected bounded chat history");
  }

  await page.locator("#languageButton").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Afaan Oromoo language toggle did not update document language");
  if (await page.locator("#signOutButton").innerText() !== "Ba'i") failures.push("Authentication controls did not translate to Afaan Oromoo");

  if (failures.length) {
    console.error("AI Tutor browser tests failed:\n - " + failures.join("\n - "));
    process.exitCode = 1;
  } else {
    console.log("AI Tutor browser tests passed: unauthenticated and unverified access blocked, verified sign-in enables chat, Firebase bearer token attached, and bilingual auth controls work.");
  }
} finally {
  await browser.close();
}
