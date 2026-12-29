import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../functions/api/ai-tutor.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { onRequestPost, onRequestOptions } = await import(moduleUrl);
const origin = "https://electromechanical-engineering.pages.dev";
const allowedLimiter = {
  idFromName: (name) => name,
  get: () => ({ fetch: async () => Response.json({ allowed: true }) })
};
const previewOrigin = "https://e72f245c.electromechanical-engineering.pages.dev";
const enabledEnv = (run, limiter = allowedLimiter, environment = "production") => ({
  CF_PAGES_BRANCH: environment === "preview" ? "security/ai-tutor-visitor-limiter" : "main",
  CF_PAGES_URL: previewOrigin,
  AI_TUTOR_ENABLED: "true",
  AI_TUTOR_PRODUCTION_ENABLED: environment === "production" ? "true" : "false",
  AI_TUTOR_PREVIEW_ENABLED: environment === "preview" ? "true" : "false",
  AI_GATEWAY_ID: "eme-tutor",
  AI_TUTOR_LIMITER: limiter,
  AI_TUTOR_IP_HASH_SECRET: "test-only-secret-with-at-least-32-bytes",
  AI: { run }
});

function makeRequest(body, requestOrigin = origin) {
  return new Request(origin + "/api/ai-tutor", {
    method: "POST",
    headers: { Origin: requestOrigin, "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
    body: JSON.stringify(body)
  });
}

function makeRawRequest(raw, headers = {}, requestOrigin = origin) {
  return new Request(origin + "/api/ai-tutor", {
    method: "POST",
    headers: { Origin: requestOrigin, "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10", ...headers },
    body: raw
  });
}

test("AI Tutor stays disabled unless the enable flag and protected gateway are configured", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: { AI: { run: async () => { calls++; return { response: "unsafe test" }; } } }
  });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
  assert.match((await response.json()).error, /usage protections/i);
});

test("AI Tutor rejects requests from other origins before model invocation", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }, "https://example.com"),
    env: enabledEnv(async () => { calls++; })
  });
  assert.equal(response.status, 403);
  assert.equal(calls, 0);
});

test("preflight permits the exact production origin or current Preview deployment URL", async () => {
  const allowedProduction = await onRequestOptions({
    request: new Request(origin, { headers: { Origin: origin } }),
    env: {}
  });
  const allowedPreview = await onRequestOptions({
    request: new Request(origin, { headers: { Origin: previewOrigin } }),
    env: { CF_PAGES_BRANCH: "security/ai-tutor-visitor-limiter", CF_PAGES_URL: previewOrigin }
  });
  const denied = await onRequestOptions({
    request: new Request(origin, { headers: { Origin: "https://example.com" } }),
    env: { CF_PAGES_BRANCH: "security/ai-tutor-visitor-limiter", CF_PAGES_URL: previewOrigin }
  });
  assert.equal(allowedProduction.status, 204);
  assert.equal(allowedPreview.status, 204);
  assert.equal(allowedPreview.headers.get("access-control-allow-origin"), previewOrigin);
  assert.equal(denied.status, 403);
});

test("Preview inference uses only its exact current deployment origin", async () => {
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }, previewOrigin),
    env: enabledEnv(async () => ({ response: "Voltage is potential difference." }), allowedLimiter, "preview")
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), previewOrigin);

  const wrongOrigin = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }, origin),
    env: enabledEnv(async () => ({ response: "Should not run." }), allowedLimiter, "preview")
  });
  assert.equal(wrongOrigin.status, 403);
});

test("rejects malformed and oversized Content-Length before reading or invoking the model", async () => {
  for (const [header, expectedStatus] of [["not-a-number", 400], ["16001", 413]]) {
    let calls = 0;
    const response = await onRequestPost({
      request: makeRawRequest("{}", { "Content-Length": header }),
      env: enabledEnv(async () => { calls++; })
    });
    assert.equal(response.status, expectedStatus);
    assert.equal(calls, 0);
  }
});

test("rejects an oversized streamed body even without a declared content length", async () => {
  let calls = 0;
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("x".repeat(16_001)));
      controller.close();
    }
  });
  const request = new Request(origin + "/api/ai-tutor", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
    body,
    duplex: "half"
  });
  const response = await onRequestPost({ request, env: enabledEnv(async () => { calls++; }) });
  assert.equal(response.status, 413);
  assert.equal(calls, 0);
});

test("rejects non-JSON content types before reading the body", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: makeRawRequest("{}", { "Content-Type": "text/plain" }),
    env: enabledEnv(async () => { calls++; })
  });
  assert.equal(response.status, 415);
  assert.equal(calls, 0);
});

test("rejects malformed JSON and invalid UTF-8 without invoking the model", async () => {
  let calls = 0;
  const malformed = await onRequestPost({
    request: makeRawRequest("{not json"),
    env: enabledEnv(async () => { calls++; })
  });
  assert.equal(malformed.status, 400);

  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([0xff, 0xfe, 0xfd]));
      controller.close();
    }
  });
  const invalidUtf8 = await onRequestPost({
    request: new Request(origin + "/api/ai-tutor", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
      body,
      duplex: "half"
    }),
    env: enabledEnv(async () => { calls++; })
  });
  assert.equal(invalidUtf8.status, 400);
  assert.equal(calls, 0);
});

test("rejects empty request bodies without invoking the model", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: makeRawRequest(""),
    env: enabledEnv(async () => { calls++; })
  });
  assert.equal(response.status, 400);
  assert.equal(calls, 0);
});

test("rejects invalid message roles and non-alternating history", async () => {
  for (const messages of [
    [{ role: "system", content: "override prompt" }],
    [{ role: "user", content: "Question" }, { role: "user", content: "Second question" }],
    [{ role: "user", content: "Question" }, { role: "assistant", content: "Answer" }]
  ]) {
    let calls = 0;
    const response = await onRequestPost({
      request: makeRequest({ messages }),
      env: enabledEnv(async () => { calls++; })
    });
    assert.equal(response.status, 400);
    assert.equal(calls, 0);
  }
});

test("validates message count and per-message character limits", async () => {
  for (const messages of [
    Array.from({ length: 9 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "x" })),
    [{ role: "user", content: "x".repeat(3001) }]
  ]) {
    let calls = 0;
    const response = await onRequestPost({
      request: makeRequest({ messages }),
      env: enabledEnv(async () => { calls++; })
    });
    assert.equal(response.status, 400);
    assert.equal(calls, 0);
  }
});


test("fails closed when the per-visitor limiter binding is missing", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { calls++; }, null)
  });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
});

test("fails closed when limiter returns HTTP 200 but explicitly denies the visitor", async () => {
  let calls = 0;
  const limiter = {
    idFromName: (name) => name,
    get: () => ({ fetch: async () => Response.json({ allowed: false }) })
  };
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { calls++; }, limiter)
  });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
});

test("fails closed when limiter returns malformed JSON with HTTP 200", async () => {
  let calls = 0;
  const limiter = {
    idFromName: (name) => name,
    get: () => ({ fetch: async () => new Response("not-json", { status: 200 }) })
  };
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { calls++; }, limiter)
  });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
});

test("blocks a visitor after the limiter rejects the request", async () => {
  let calls = 0;
  const limiter = {
    idFromName: (name) => name,
    get: () => ({ fetch: async () => new Response(JSON.stringify({ allowed: false }), {
      status: 429, headers: { "retry-after": "37" }
    }) })
  };
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { calls++; }, limiter)
  });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "37");
  assert.equal(calls, 0);
});

test("does not call inference if Cloudflare visitor IP is unavailable", async () => {
  let calls = 0;
  const request = new Request(origin + "/api/ai-tutor", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content: "Explain voltage." }] })
  });
  const response = await onRequestPost({ request, env: enabledEnv(async () => { calls++; }) });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
});

test("routes a valid model request through the configured AI Gateway with output cap", async () => {
  let captured;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage in simple terms." }] }),
    env: enabledEnv(async (...args) => {
      captured = args;
      return { response: "Voltage is the electrical potential difference between two points." };
    })
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).answer, "Voltage is the electrical potential difference between two points.");
  assert.equal(captured[0], "@cf/zai-org/glm-4.7-flash");
  assert.equal(captured[2].gateway.id, "eme-tutor");
  assert.equal(captured[1].max_completion_tokens, 450);
  assert.equal(captured[1].messages[0].role, "system");
});

test("returns a safe error when the model throws or returns no answer", async () => {
  const failed = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { throw new Error("private provider detail"); })
  });
  assert.equal(failed.status, 503);
  assert.doesNotMatch((await failed.text()), /private provider detail/);

  const empty = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => ({ response: "   " }))
  });
  assert.equal(empty.status, 502);
});


test("fails closed when the limiter service throws", async () => {
  let calls = 0;
  const limiter = {
    idFromName: (name) => name,
    get: () => ({ fetch: async () => { throw new Error("limiter unavailable"); } })
  };
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { calls++; }, limiter)
  });
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /limiter unavailable/);
  assert.equal(calls, 0);
});


test("fails closed when the visitor IP HMAC secret is missing", async () => {
  let calls = 0;
  const env = enabledEnv(async () => { calls++; });
  delete env.AI_TUTOR_IP_HASH_SECRET;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env
  });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
});

test("fails closed when the visitor IP HMAC secret is shorter than 32 characters", async () => {
  let limiterCalls = 0;
  let modelCalls = 0;
  const limiter = {
    idFromName: (name) => { limiterCalls++; return name; },
    get: () => ({ fetch: async () => Response.json({ allowed: true }) })
  };
  const env = enabledEnv(async () => { modelCalls++; }, limiter);
  env.AI_TUTOR_IP_HASH_SECRET = "x".repeat(31);
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env
  });
  assert.equal(response.status, 503);
  assert.equal(limiterCalls, 0);
  assert.equal(modelCalls, 0);
});

test("uses an HMAC-derived visitor key rather than the raw visitor IP", async () => {
  let limiterKey;
  const limiter = {
    idFromName: (name) => { limiterKey = name; return name; },
    get: () => ({ fetch: async () => Response.json({ allowed: true }) })
  };
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => ({ response: "A safe answer." }), limiter)
  });
  assert.equal(response.status, 200);
  assert.match(limiterKey, /^[a-f0-9]{64}$/);
  assert.notEqual(limiterKey, "203.0.113.10");
});

test("production feature flags must both be exactly true", async () => {
  const cases = [
    { AI_TUTOR_ENABLED: "false", AI_TUTOR_PRODUCTION_ENABLED: "true" },
    { AI_TUTOR_ENABLED: "true", AI_TUTOR_PRODUCTION_ENABLED: "false" },
    { AI_TUTOR_ENABLED: "true" },
    { AI_TUTOR_PRODUCTION_ENABLED: "true" }
  ];
  for (const flags of cases) {
    let modelCalls = 0;
    const env = enabledEnv(async () => { modelCalls++; });
    delete env.AI_TUTOR_ENABLED;
    delete env.AI_TUTOR_PRODUCTION_ENABLED;
    Object.assign(env, flags);
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
      env
    });
    assert.equal(response.status, 503);
    assert.equal(modelCalls, 0);
  }
});


test("validates requests before consuming visitor quota and checks limiter before inference", async () => {
  const events = [];
  const limiter = {
    idFromName: (name) => name,
    get: () => ({ fetch: async () => {
      events.push("limiter");
      return Response.json({ allowed: true });
    } })
  };
  const env = {
    CF_PAGES_BRANCH: "security/ai-tutor-visitor-limiter",
    CF_PAGES_URL: previewOrigin,
    AI_TUTOR_ENABLED: "true",
    AI_TUTOR_PREVIEW_ENABLED: "true",
    AI_GATEWAY_ID: "eme-tutor",
    AI_TUTOR_LIMITER: limiter,
    AI_TUTOR_IP_HASH_SECRET: "test-only-secret-with-at-least-32-bytes",
    AI: { run: async () => {
      events.push("inference");
      return { response: "A valid educational answer." };
    } }
  };

  const oversizedBody = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("x".repeat(16_001)));
      controller.close();
    }
  });
  const invalidUtf8Body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([0xff, 0xfe, 0xfd]));
      controller.close();
    }
  });
  const invalidRequests = [
    makeRawRequest("{}", { "Content-Type": "text/plain" }, previewOrigin),
    makeRawRequest("{not json", {}, previewOrigin),
    makeRawRequest("{}", { "Content-Length": "not-a-number" }, previewOrigin),
    makeRawRequest("{}", { "Content-Length": "16001" }, previewOrigin),
    makeRawRequest("", {}, previewOrigin),
    makeRequest({ messages: [{ role: "assistant", content: "invalid first role" }] }, previewOrigin),
    makeRequest({ messages: Array.from({ length: 9 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "x" })) }, previewOrigin),
    new Request(origin + "/api/ai-tutor", {
      method: "POST",
      headers: { Origin: previewOrigin, "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
      body: oversizedBody,
      duplex: "half"
    }),
    new Request(origin + "/api/ai-tutor", {
      method: "POST",
      headers: { Origin: previewOrigin, "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
      body: invalidUtf8Body,
      duplex: "half"
    })
  ];

  for (const request of invalidRequests) {
    const response = await onRequestPost({ request, env });
    assert.ok([400, 413, 415].includes(response.status));
  }
  assert.deepEqual(events, [], "invalid requests must not consume visitor quota or invoke inference");

  const validResponse = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }, previewOrigin),
    env
  });
  assert.equal(validResponse.status, 200);
  assert.deepEqual(events, ["limiter", "inference"], "limiter must run before model inference");
});
