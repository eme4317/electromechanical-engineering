import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const clientUrl = new URL("../../../prototypes/learner-auth/firebase-auth-client.js", import.meta.url);
const readmeUrl = new URL("../../../prototypes/learner-auth/README.md", import.meta.url);
const harnessUrl = new URL("../../../prototypes/learner-auth/test-harness.js", import.meta.url);
const client = await readFile(clientUrl, "utf8");
const readme = await readFile(readmeUrl, "utf8");
const harness = await readFile(harnessUrl, "utf8");

test("Firebase client uses official modular CDN SDK and registered EME project", () => {
  assert.match(client, /firebasejs\/13\.5\.1\/firebase-app\.js/);
  assert.match(client, /firebasejs\/13\.5\.1\/firebase-auth\.js/);
  assert.match(client, /projectId:\s*"eme-learning-platform"/);
  assert.match(client, /appId:\s*"1:283912313931:web:9934869b5b64a7695941ce"/);
  assert.match(client, /authDomain:\s*"eme-learning-platform\.firebaseapp\.com"/);
});

test("client supports enabled sign-in and account recovery flows", () => {
  for (const name of [
    "initializeEmEAuth", "registerWithEmailPassword", "signInWithEmailPassword",
    "resendVerificationEmail",
    "requestPasswordReset", "signOutLearner", "observeLearnerAuthState",
    "getVerifiedLearnerIdToken",
  ]) assert.match(client, new RegExp("export async function " + name + "\\b"));
  assert.match(client, /export function signInWithGooglePopup\\b/);
  assert.match(client, /signInWithPopup\(authInstance,\s*new GoogleAuthProvider\(\)\)/);
  const popupFunction = client.match(/export function signInWithGooglePopup\(\) \{([\s\S]*?)\n\}/)?.[1] || "";
  assert.ok(popupFunction.includes("signInWithPopup(authInstance"), "Google popup must start from the click handler");
  assert.doesNotMatch(popupFunction, /await\s+initializeEmEAuth/, "Google popup must not await initialization inside the click handler");
  assert.doesNotMatch(client, /signInWithRedirect|getRedirectResult/);
  assert.match(client, /sendEmailVerification\(credential\.user\)/);
  assert.match(client, /sendPasswordResetEmail\(auth,\s*email\.trim\(\)\)/);
});

test("client uses session persistence and never manually stores credentials or tokens", () => {
  assert.match(client, /browserSessionPersistence/);
  assert.match(client, /setPersistence\(auth,\s*browserSessionPersistence\)/);
  assert.doesNotMatch(client, /localStorage|sessionStorage/);
  assert.doesNotMatch(client, /service.?account|private.?key/i);
  assert.doesNotMatch(client, /getAnalytics|firebase-analytics/);
});

test("only verified email accounts can obtain an ID token", () => {
  assert.match(client, /if\s*\(!user\.emailVerified\)/);
  assert.match(client, /getIdToken\(user,\s*true\)/);
  assert.match(client, /Verify your email address before syncing learning progress/);
});

test("prototype remains disconnected from public pages and learner API", () => {
  assert.match(readme, /not connected to any public page and not deployed/i);
  assert.match(readme, /No request to the undeployed learner Worker/);
  assert.match(readme, /No HTML page, navigation link, or public registration\/sign-in UI/);
  assert.doesNotMatch(client, /fetch\s*\(|XMLHttpRequest|WebSocket/);
});

test("test harness exercises Firebase only and never exposes or sends ID tokens", () => {
  assert.match(readme, /noindex, unlinked test-only harness/i);
  assert.match(harness, /getVerifiedLearnerIdToken/);
  assert.match(harness, /token was not displayed, stored, or sent anywhere/);
  assert.doesNotMatch(harness, /fetch\\s*\\(|XMLHttpRequest|WebSocket/);
  assert.doesNotMatch(harness, /localStorage|sessionStorage/);
  assert.doesNotMatch(harness, /textContent\s*=\s*[^;]*token/i);
});
