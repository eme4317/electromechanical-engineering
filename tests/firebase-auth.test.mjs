import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../functions/api/_firebase-auth.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { verifyFirebaseIdToken } = await import(moduleUrl);

const PROJECT = "eme-learning-platform";
const API_KEY = "synthetic-test-api-key";
const now = () => Math.floor(Date.now() / 1000);
const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "eme-synthetic-key", alg: "RS256", use: "sig" };

function base64url(value) {
  return Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");
}

function makeToken(overrides = {}, signingKey = privateKey) {
  const issued = now();
  const header = base64url({ alg: "RS256", typ: "JWT", kid: "eme-synthetic-key" });
  const claims = base64url({
    iss: `https://securetoken.google.com/${PROJECT}`,
    aud: PROJECT,
    sub: "synthetic-alice",
    iat: issued,
    exp: issued + 3600,
    auth_time: issued,
    email_verified: true,
    ...overrides
  });
  const input = header + "." + claims;
  return input + "." + sign("RSA-SHA256", Buffer.from(input), signingKey).toString("base64url");
}

function makeFetch(account = {}, expectedApiKey = API_KEY) {
  return async (url) => {
    if (String(url).startsWith("https://www.googleapis.com/service_accounts/")) {
      return Response.json({ keys: [jwk] }, { headers: { "cache-control": "public, max-age=3600" } });
    }
    if (String(url).startsWith("https://identitytoolkit.googleapis.com/")) {
      assert.equal(new URL(String(url)).searchParams.get("key"), expectedApiKey);
      return Response.json({
        users: [{
          localId: "synthetic-alice",
          emailVerified: true,
          disabled: false,
          validSince: String(now() - 10),
          ...account
        }]
      });
    }
    throw new Error("Unexpected URL");
  };
}

const env = { FIREBASE_PROJECT_ID: PROJECT, FIREBASE_WEB_API_KEY: API_KEY };
function request(token) {
  return new Request("https://eme.example/api/ai-tutor", {
    headers: token ? { Authorization: "Bearer " + token } : {}
  });
}

test("accepts a correctly signed, verified synthetic Firebase ID token", async () => {
  const result = await verifyFirebaseIdToken(request(makeToken()), env, makeFetch());
  assert.equal(result.uid, "synthetic-alice");
});

test("uses the existing EME Firebase Web configuration when optional variables are absent", async () => {
  const result = await verifyFirebaseIdToken(
    request(makeToken()),
    {},
    makeFetch({}, "AIzaSyAWTOa9tWqJ-MzdISqmCpvBU9ovys0v_dI")
  );
  assert.equal(result.uid, "synthetic-alice");
});

test("rejects a missing bearer token", async () => {
  await assert.rejects(() => verifyFirebaseIdToken(request(null), env, makeFetch()), error => error.status === 401);
});

test("rejects a token with an invalid signature", async () => {
  const token = makeToken();
  const parts = token.split(".");
  parts[2] = base64url("not-a-valid-signature");
  await assert.rejects(() => verifyFirebaseIdToken(request(parts.join(".")), env, makeFetch()), error => error.status === 401);
});

test("rejects expired tokens", async () => {
  await assert.rejects(() => verifyFirebaseIdToken(request(makeToken({ exp: now() - 1 })), env, makeFetch()), error => error.status === 401);
});

test("rejects a token for another Firebase project", async () => {
  await assert.rejects(() => verifyFirebaseIdToken(request(makeToken({ aud: "another-project" })), env, makeFetch()), error => error.status === 401);
});

test("rejects unverified email accounts", async () => {
  await assert.rejects(() => verifyFirebaseIdToken(request(makeToken({ email_verified: false })), env, makeFetch()), error => error.status === 401);
});

test("rejects disabled Firebase accounts", async () => {
  await assert.rejects(() => verifyFirebaseIdToken(request(makeToken()), env, makeFetch({ disabled: true })), error => error.status === 401);
});

test("rejects revoked sessions using Firebase validSince", async () => {
  await assert.rejects(() => verifyFirebaseIdToken(request(makeToken()), env, makeFetch({ validSince: String(now() + 5) })), error => error.status === 401);
});

test("fails closed when Firebase account status cannot be checked", async () => {
  const failingFetch = async (url) => {
    if (String(url).startsWith("https://www.googleapis.com/service_accounts/")) {
      return Response.json({ keys: [jwk] }, { headers: { "cache-control": "public, max-age=3600" } });
    }
    throw new Error("synthetic network failure");
  };
  await assert.rejects(() => verifyFirebaseIdToken(request(makeToken()), env, failingFetch), error => error.status === 503);
});
