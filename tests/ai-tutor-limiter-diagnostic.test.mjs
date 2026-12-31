import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../functions/api/ai-tutor-limiter-check.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { onRequestPost } = await import(moduleUrl);
const preview = "https://test-branch.electromechanical-engineering.pages.dev";
const origin = "https://electromechanical-engineering.pages.dev";
const secret = "test-only-secret-with-at-least-32-bytes";

function request(requestOrigin = preview) {
  return new Request(preview + "/api/ai-tutor-limiter-check", {
    method: "POST",
    headers: { Origin: requestOrigin, "CF-Connecting-IP": "203.0.113.10" }
  });
}

function env(limiter, overrides = {}) {
  return {
    CF_PAGES_BRANCH: "test/ai-tutor-limiter-live-diagnostic",
    CF_PAGES_URL: preview,
    AI_TUTOR_LIMITER_DIAGNOSTICS_ENABLED: "true",
    AI_TUTOR_IP_HASH_SECRET: secret,
    AI_TUTOR_LIMITER: limiter,
    ...overrides
  };
}

test("production is always denied even if diagnostic flag is accidentally enabled", async () => {
  const response = await onRequestPost({
    request: request(origin),
    env: env({}, { CF_PAGES_BRANCH: "main", CF_PAGES_URL: origin })
  });
  assert.equal(response.status, 404);
});

test("preview diagnostic stays disabled unless its explicit flag is true", async () => {
  const response = await onRequestPost({
    request: request(),
    env: env({}, { AI_TUTOR_LIMITER_DIAGNOSTICS_ENABLED: "false" })
  });
  assert.equal(response.status, 404);
});

test("rejects a mismatched Origin before calling the limiter", async () => {
  let calls = 0;
  const limiter = { idFromName: () => "id", get: () => ({ fetch: async () => { calls++; } }) };
  const response = await onRequestPost({ request: request(origin), env: env(limiter) });
  assert.equal(response.status, 403);
  assert.equal(calls, 0);
});

test("calls the Durable Object binding and returns only safe status metadata", async () => {
  let fetchUrl;
  let fetchOptions;
  let objectName;
  const limiter = {
    idFromName: name => { objectName = name; return "object-id"; },
    get: id => {
      assert.equal(id, "object-id");
      return { fetch: async (url, options) => {
        fetchUrl = url;
        fetchOptions = options;
        return Response.json({ allowed: true, remaining: 4 });
      }};
    }
  };
  const response = await onRequestPost({ request: request(), env: env(limiter) });
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.deepEqual(JSON.parse(body), {
    ok: true, limiter: "reachable", allowed: true, remaining: 4
  });
  assert.equal(fetchUrl, "https://ai-tutor-limiter.internal/check");
  assert.equal(fetchOptions.method, "POST");
  assert.deepEqual(JSON.parse(fetchOptions.body), { action: "check" });
  assert.match(objectName, /^[a-f0-9]{64}$/);
  assert.doesNotMatch(body, /203\.0\.113\.10/);
});

test("fails closed when IP, secret, or Durable Object binding is missing", async () => {
  const noIp = new Request(preview + "/api/ai-tutor-limiter-check", {
    method: "POST", headers: { Origin: preview }
  });
  const missingIp = await onRequestPost({ request: noIp, env: env({ idFromName: () => "id" }) });
  assert.equal(missingIp.status, 503);

  const missingSecret = await onRequestPost({
    request: request(), env: env({ idFromName: () => "id" }, { AI_TUTOR_IP_HASH_SECRET: "short" })
  });
  assert.equal(missingSecret.status, 503);

  const missingBinding = await onRequestPost({ request: request(), env: env(null) });
  assert.equal(missingBinding.status, 503);
});

test("propagates rate limiting and fails closed on invalid Durable Object responses", async () => {
  const limited = await onRequestPost({
    request: request(),
    env: env({ idFromName: () => "id", get: () => ({ fetch: async () => new Response("{}", { status: 429 }) }) })
  });
  assert.equal(limited.status, 429);

  const invalid = await onRequestPost({
    request: request(),
    env: env({ idFromName: () => "id", get: () => ({ fetch: async () => Response.json({ allowed: false }) }) })
  });
  assert.equal(invalid.status, 503);
});
