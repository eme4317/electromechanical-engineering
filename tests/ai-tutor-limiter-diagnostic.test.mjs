import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/limiter-diagnostic.js";

const secret = "test-only-preview-probe-secret-at-least-32-bytes";
const baseEnv = (overrides = {}) => ({
  CF_PAGES_BRANCH: "feature/step-4-learning-progress",
  AI_TUTOR_ENABLED: "false",
  AI_TUTOR_PREVIEW_ENABLED: "false",
  AI_TUTOR_LIMITER_PROBE_SECRET: secret,
  AI_TUTOR_LIMITER: {
    idFromName: name => name,
    get: () => ({ fetch: async () => Response.json({ allowed: true }) })
  },
  ...overrides
});

function request(token = secret) {
  return new Request("https://preview.example/api/limiter-diagnostic?token=" + encodeURIComponent(token));
}

test("diagnostic is unavailable outside the approved Preview branch or while either Tutor switch is enabled", async () => {
  for (const env of [
    baseEnv({ CF_PAGES_BRANCH: "main" }),
    baseEnv({ CF_PAGES_BRANCH: "feature/other" }),
    baseEnv({ AI_TUTOR_ENABLED: "true" }),
    baseEnv({ AI_TUTOR_PREVIEW_ENABLED: "true" })
  ]) {
    const response = await onRequestGet({ request: request(), env });
    assert.equal(response.status, 404);
  }
});

test("diagnostic rejects a missing or incorrect one-time secret without calling the limiter", async () => {
  let calls = 0;
  const env = baseEnv({
    AI_TUTOR_LIMITER: {
      idFromName: name => name,
      get: () => ({ fetch: async () => { calls++; return Response.json({ allowed: true }); } })
    }
  });
  for (const token of ["", "incorrect-token-with-at-least-32-bytes-000"]) {
    const response = await onRequestGet({ request: request(token), env });
    assert.equal(response.status, 404);
  }
  assert.equal(calls, 0);
});

test("diagnostic sends six concurrent requests to one dedicated object and expects five allowed plus one 429", async () => {
  let calls = 0;
  let inFlight = 0;
  let maxInFlight = 0;
  let release;
  const allStarted = new Promise(resolve => { release = resolve; });
  const env = baseEnv({
    AI_TUTOR_LIMITER: {
      idFromName: name => name,
      get: id => {
        assert.equal(id, "eme-ai-tutor-preview-concurrency-probe-v1");
        return {
          fetch: async (_url, options) => {
            assert.equal(options.method, "POST");
            assert.deepEqual(JSON.parse(options.body), { action: "check" });
            const index = calls++;
            inFlight++;
            maxInFlight = Math.max(maxInFlight, inFlight);
            if (calls === 6) release();
            await allStarted;
            inFlight--;
            return index < 5
              ? Response.json({ allowed: true }, { status: 200 })
              : Response.json({ allowed: false }, { status: 429 });
          }
        };
      }
    }
  });

  const response = await onRequestGet({ request: request(), env });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.passed, true);
  assert.equal(body.requests_sent_concurrently, 6);
  assert.equal(body.allowed, 5);
  assert.equal(body.rate_limited, 1);
  assert.equal(body.inference_enabled, false);
  assert.equal(body.inference_calls, 0);
  assert.equal(body.monthly_budget_touched, false);
  assert.equal(calls, 6);
  assert.equal(maxInFlight, 6);
  assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
});

test("diagnostic fails closed when the Preview Durable Object binding is missing", async () => {
  const response = await onRequestGet({
    request: request(),
    env: baseEnv({ AI_TUTOR_LIMITER: undefined })
  });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).passed, false);
});
