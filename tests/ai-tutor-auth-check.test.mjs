import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../functions/api/ai-tutor/auth-check.js", import.meta.url), "utf8");
const authSource = await readFile(new URL("../functions/api/_firebase-auth.js", import.meta.url), "utf8");
const authModuleUrl = "data:text/javascript;base64," + Buffer.from(authSource).toString("base64");
const sourceWithAuth = source.replace('from "../_firebase-auth.js"', `from "${authModuleUrl}"`);
const moduleUrl = "data:text/javascript;base64," + Buffer.from(sourceWithAuth).toString("base64");
const { onRequestGet, onRequestOptions } = await import(moduleUrl);

const origin = "https://ai-tutor-isolated.electromechanical-engineering.pages.dev";
const productionOrigin = "https://electromechanical-engineering.pages.dev";
const env = (limiter = { idFromName: name => name, get: () => ({ fetch: async () => Response.json({ allowed: true }) }) }) => ({
  CF_PAGES_BRANCH: "ai-tutor-isolated",
  CF_PAGES_URL: "https://381a6fef.electromechanical-engineering.pages.dev",
  AI_TUTOR_IP_HASH_SECRET: "test-only-secret-with-at-least-32-bytes",
  AI_TUTOR_LIMITER: limiter
});
const request = (authorization = "Bearer synthetic-token", requestOrigin = origin) =>
  new Request(origin + "/api/ai-tutor/auth-check", {
    method: "GET",
    headers: { Origin: requestOrigin, Authorization: authorization, "CF-Connecting-IP": "203.0.113.10" }
  });
const productionEnv = () => ({
  ...env(),
  CF_PAGES_BRANCH: "main",
  AI_TUTOR_ENABLED: "true",
  AI_TUTOR_FIREBASE_AUTH_ENABLED: "true"
});
const productionRequest = (requestOrigin = productionOrigin) =>
  new Request(productionOrigin + "/api/ai-tutor/auth-check", {
    method: "GET",
    headers: { Origin: requestOrigin, Authorization: "Bearer synthetic-token", "CF-Connecting-IP": "203.0.113.10" }
  });

test("auth check is available only on the exact approved preview branch and origin", async () => {
  for (const [candidateEnv, candidateOrigin] of [
    [{ ...env(), CF_PAGES_BRANCH: "main" }, origin],
    [{ ...env(), CF_PAGES_BRANCH: "other-preview" }, origin],
    [env(), "https://attacker.example"],
    [{ ...env(), CF_PAGES_URL: "https://attacker.example" }, origin]
  ]) {
    const response = await onRequestGet({ request: request("Bearer synthetic-token", candidateOrigin), env: candidateEnv }, async () => {
      assert.fail("Authentication must not run outside the approved preview");
    });
    assert.equal(response.status, 403);
  }
});

test("accepts same-origin GET requests when the browser omits Origin", async () => {
  const sameOriginGet = new Request(origin + "/api/ai-tutor/auth-check", {
    method: "GET",
    headers: { Authorization: "Bearer synthetic-token", "CF-Connecting-IP": "203.0.113.10" }
  });
  const response = await onRequestGet({ request: sameOriginGet, env: env() }, async () => ({ uid: "private-user-id" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { verified: true });
});

test("preflight is limited to the approved preview", async () => {
  const allowed = await onRequestOptions({ request: new Request(origin, { headers: { Origin: origin } }), env: env() });
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("access-control-allow-methods"), "GET, OPTIONS");
  const blocked = await onRequestOptions({ request: new Request(origin, { headers: { Origin: origin } }), env: { ...env(), CF_PAGES_BRANCH: "main" } });
  assert.equal(blocked.status, 403);
});

test("production auth-check requires its explicit Firebase-auth opt-in and returns production CORS", async () => {
  const disabled = await onRequestGet({ request: productionRequest(), env: { ...productionEnv(), AI_TUTOR_FIREBASE_AUTH_ENABLED: "false" } }, async () => {
    assert.fail("Production auth must remain closed without its explicit opt-in");
  });
  assert.equal(disabled.status, 403);

  const response = await onRequestGet({ request: productionRequest(), env: productionEnv() }, async () => ({ uid: "synthetic-production-user" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { verified: true });
  assert.equal(response.headers.get("access-control-allow-origin"), productionOrigin);
});

test("production preflight requires the same explicit Firebase-auth opt-in", async () => {
  const blocked = await onRequestOptions({ request: new Request(productionOrigin, { headers: { Origin: productionOrigin } }), env: { ...productionEnv(), AI_TUTOR_FIREBASE_AUTH_ENABLED: "false" } });
  assert.equal(blocked.status, 403);
  const allowed = await onRequestOptions({ request: new Request(productionOrigin, { headers: { Origin: productionOrigin } }), env: productionEnv() });
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("access-control-allow-origin"), productionOrigin);
});

test("requires a Firebase bearer token before invoking verification", async () => {
  for (const authorization of ["", "Basic abc", "Bearer "]) {
    const response = await onRequestGet({ request: request(authorization), env: env() }, async () => {
      assert.fail("Verifier must not run without a valid bearer header");
    });
    assert.equal(response.status, 401);
  }
});

test("returns only a minimal success result for a verified identity and does not require AI", async () => {
  let authCalls = 0;
  let limiterCalls = 0;
  const limiter = { idFromName: name => name, get: () => ({ fetch: async () => {
    limiterCalls++;
    return Response.json({ allowed: true });
  } }) };
  const response = await onRequestGet({ request: request(), env: env(limiter) }, async () => {
    authCalls++;
    return { uid: "private-user-id" };
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { verified: true });
  assert.equal(authCalls, 1);
  assert.equal(limiterCalls, 1);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("returns a generic authentication failure without exposing identity details", async () => {
  const response = await onRequestGet({ request: request(), env: env() }, async () => {
    const error = new Error("private account details");
    error.status = 401;
    throw error;
  });
  assert.equal(response.status, 401);
  const body = await response.text();
  assert.match(body, /"verified":false/);
  assert.doesNotMatch(body, /private account details|private-user-id/);
});

test("fails closed when the visitor limiter denies or is unavailable", async () => {
  for (const limiter of [
    { idFromName: name => name, get: () => ({ fetch: async () => new Response("limited", { status: 429, headers: { "retry-after": "41" } }) }) },
    { idFromName: name => name, get: () => ({ fetch: async () => new Response("unavailable", { status: 503 }) }) }
  ]) {
    let authCalls = 0;
    const response = await onRequestGet({ request: request(), env: env(limiter) }, async () => {
      authCalls++;
      return { uid: "private-user-id" };
    });
    assert.ok([429, 503].includes(response.status));
    if (response.status === 503) {
      const body = await response.json();
      assert.equal(body.code, "AUTH_CHECK_LIMITER_HTTP");
    }
    assert.equal(authCalls, 0);
  }
});

test("accepts a body-free GET verification request", async () => {
  let authCalls = 0;
  const emptyRequest = new Request(origin + "/api/ai-tutor/auth-check", {
    method: "GET",
    headers: { Origin: origin, Authorization: "Bearer synthetic-token", "CF-Connecting-IP": "203.0.113.10" }
  });
  const response = await onRequestGet({ request: emptyRequest, env: env() }, async () => {
    authCalls++;
    return { uid: "private-user-id" };
  });
  assert.equal(response.status, 200);
  assert.equal(authCalls, 1);
});

test("rejects GET requests carrying a body and does not expose server errors", async () => {
  const withBody = new Request(origin + "/api/ai-tutor/auth-check", {
    method: "GET",
    headers: { Origin: origin, Authorization: "Bearer synthetic-token", "CF-Connecting-IP": "203.0.113.10", "Content-Type": "application/json" },
  });
  const response = await onRequestGet({ request: withBody, env: env() }, async () => {
    assert.fail("Verifier must not run for a body-bearing request");
  });
  assert.equal(response.status, 400);

  const unavailable = await onRequestGet({ request: request(), env: env() }, async () => {
    throw new Error("private provider detail");
  });
  assert.equal(unavailable.status, 503);
  assert.doesNotMatch(await unavailable.text(), /private provider detail/);
});
