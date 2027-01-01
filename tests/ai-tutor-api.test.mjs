import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { generateKeyPairSync, sign } from "node:crypto";

const source = await readFile(new URL("../functions/api/ai-tutor.js", import.meta.url), "utf8");
const authSource = await readFile(new URL("../functions/api/_firebase-auth.js", import.meta.url), "utf8");
const authModuleUrl = "data:text/javascript;base64," + Buffer.from(authSource).toString("base64");
const sourceWithAuth = source.replace('from "./_firebase-auth.js"', `from "${authModuleUrl}"`);
const moduleUrl = "data:text/javascript;base64," + Buffer.from(sourceWithAuth).toString("base64");
const { onRequestPost: secureOnRequestPost, onRequestOptions } = await import(moduleUrl);
const onRequestPost = context => secureOnRequestPost(context, async () => ({ uid: "synthetic-alice" }));
const origin = "https://electromechanical-engineering.pages.dev";
const allowedLimiter = {
  idFromName: (name) => name,
  get: () => ({ fetch: async () => Response.json({ allowed: true }) })
};
const previewOrigin = "https://ai-tutor-isolated.electromechanical-engineering.pages.dev";
const previewDeploymentUrl = "https://e72f245c.electromechanical-engineering.pages.dev";
const enabledEnv = (run, limiter = allowedLimiter, environment = "production") => ({
  CF_PAGES_BRANCH: environment === "preview" ? "ai-tutor-isolated" : "main",
  CF_PAGES_URL: previewDeploymentUrl,
  AI_TUTOR_ENABLED: "true",
  AI_TUTOR_FIREBASE_AUTH_ENABLED: "true",
  AI_TUTOR_PRODUCTION_ENABLED: environment === "production" ? "true" : "false",
  AI_TUTOR_PREVIEW_ENABLED: environment === "preview" ? "true" : "false",
  AI_TUTOR_GLOBAL_DAILY_LIMIT: "25",
  AI_GATEWAY_ID: "eme-tutor",
  AI_TUTOR_LIMITER: limiter,
  AI_TUTOR_IP_HASH_SECRET: "test-only-secret-with-at-least-32-bytes",
  FIREBASE_PROJECT_ID: "eme-learning-platform",
  FIREBASE_WEB_API_KEY: "synthetic-test-api-key",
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

test("AI Tutor stays disabled unless the environment is explicitly enabled", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: { CF_PAGES_BRANCH: "main", AI: { run: async () => { calls++; return { response: "unsafe test" }; } } }
  });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
  assert.match((await response.json()).error, /currently disabled in this environment/i);
});

test("legacy production flags cannot enable the Firebase rebuild without its new opt-in", async () => {
  let inferenceCalls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: {
      CF_PAGES_BRANCH: "main",
      AI_TUTOR_ENABLED: "true",
      AI_TUTOR_PRODUCTION_ENABLED: "true",
      AI: { run: async () => { inferenceCalls++; } }
    }
  });
  assert.equal(response.status, 503);
  assert.equal(inferenceCalls, 0);
});

test("fails closed when Cloudflare Pages branch context is missing", async () => {
  const response = await onRequestOptions({
    request: new Request(origin, { headers: { Origin: origin } }),
    env: {}
  });
  assert.equal(response.status, 403);
});

test("fails closed on POST when Cloudflare Pages branch context and Origin are missing", async () => {
  let inferenceCalls = 0;
  const response = await secureOnRequestPost({
    request: new Request("https://eme.example/api/ai-tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Explain voltage." }] })
    }),
    env: {
      AI_TUTOR_ENABLED: "true",
      AI_TUTOR_FIREBASE_AUTH_ENABLED: "true",
      AI_TUTOR_PRODUCTION_ENABLED: "true",
      AI_TUTOR_LIMITER: allowedLimiter,
      AI_TUTOR_IP_HASH_SECRET: "test-only-secret-with-at-least-32-bytes",
      AI: { run: async () => { inferenceCalls++; return { response: "unsafe test" }; } }
    }
  });
  assert.equal(response.status, 503);
  assert.equal(inferenceCalls, 0);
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

test("preflight permits production or the exact reviewed Preview branch alias, not its deployment URL", async () => {
  const allowedProduction = await onRequestOptions({
    request: new Request(origin, { headers: { Origin: origin } }),
    env: { CF_PAGES_BRANCH: "main" }
  });
  const allowedPreview = await onRequestOptions({
    request: new Request(origin, { headers: { Origin: previewOrigin } }),
    env: { CF_PAGES_BRANCH: "ai-tutor-isolated", CF_PAGES_URL: previewDeploymentUrl }
  });
  const deploymentUrlDenied = await onRequestOptions({
    request: new Request(origin, { headers: { Origin: previewDeploymentUrl } }),
    env: { CF_PAGES_BRANCH: "ai-tutor-isolated", CF_PAGES_URL: previewDeploymentUrl }
  });
  const denied = await onRequestOptions({
    request: new Request(origin, { headers: { Origin: "https://example.com" } }),
    env: { CF_PAGES_BRANCH: "ai-tutor-isolated", CF_PAGES_URL: previewDeploymentUrl }
  });
  assert.equal(allowedProduction.status, 204);
  assert.equal(allowedPreview.status, 204);
  assert.equal(allowedPreview.headers.get("access-control-allow-origin"), previewOrigin);
  assert.equal(deploymentUrlDenied.status, 403, "unique deployment URL must not be an allowed origin");
  assert.match(allowedPreview.headers.get("access-control-allow-headers"), /Authorization/i);
  assert.equal(denied.status, 403);
});

test("denies all Preview branches except the reviewed AI Tutor development branch", async () => {
  const unapprovedEnv = {
    CF_PAGES_BRANCH: "another-feature-branch",
    CF_PAGES_URL: previewDeploymentUrl,
    AI_TUTOR_ENABLED: "true",
    AI_TUTOR_PREVIEW_ENABLED: "true"
  };
  const options = await onRequestOptions({
    request: new Request(origin + "/api/ai-tutor", { method: "OPTIONS", headers: { Origin: previewOrigin } }),
    env: unapprovedEnv
  });
  assert.equal(options.status, 403);
  let inferenceCalls = 0;
  const response = await secureOnRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }, previewOrigin),
    env: { ...unapprovedEnv, AI: { run: async () => { inferenceCalls++; } } }
  });
  assert.equal(response.status, 403);
  assert.equal(inferenceCalls, 0);
});

test("Preview inference accepts only the exact reviewed branch alias", async () => {
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }, previewOrigin),
    env: enabledEnv(async () => ({ response: "Voltage is potential difference." }), allowedLimiter, "preview")
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), previewOrigin);

  const wrongOrigin = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }, previewDeploymentUrl),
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

test("enforces the per-account quota after the visitor quota and before inference", async () => {
  const names = [];
  let inferenceCalls = 0;
  const limiter = {
    idFromName(name) { names.push(name); return name; },
    get(name) {
      return { fetch: async () => name.startsWith("user-")
        ? Response.json({ allowed: false }, { status: 429 })
        : Response.json({ allowed: true }) };
    }
  };
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain current." }] }),
    env: enabledEnv(async () => { inferenceCalls++; }, limiter)
  });
  assert.equal(response.status, 429);
  assert.equal(inferenceCalls, 0);
  assert.equal(names.length, 2);
  assert.match(names[0], /^[a-f0-9]{64}$/);
  assert.match(names[1], /^user-[a-f0-9]{64}$/);
  assert.equal(names.some(name => name.includes("synthetic-alice")), false);
});

test("fails closed when account quota protection is unavailable", async () => {
  const limiter = {
    idFromName: name => name,
    get: name => ({ fetch: async () => name.startsWith("user-")
      ? new Response("unavailable", { status: 503 })
      : Response.json({ allowed: true }) })
  };
  let inferenceCalls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain current." }] }),
    env: enabledEnv(async () => { inferenceCalls++; }, limiter)
  });
  assert.equal(response.status, 503);
  assert.equal(inferenceCalls, 0);
});

test("routes a valid model request through the EME gateway with request logging disabled", async () => {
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
  assert.equal(captured.length, 3, "inference must pass gateway options to the AI binding");
  assert.equal(captured[1].max_completion_tokens, 450);
  assert.equal(captured[1].messages[0].role, "system");
  assert.deepEqual(captured[2], { gateway: { id: "eme-tutor" }, collectLog: false });
});

test("checks AI binding and gateway configuration before consuming the global daily quota", async () => {
  for (const missing of ["AI", "AI_GATEWAY_ID"]) {
    const dailyCalls = [];
    const limiter = {
      idFromName: name => name,
      get: name => ({ fetch: async () => {
        dailyCalls.push(name);
        return Response.json({ allowed: true });
      } })
    };
    const env = enabledEnv(async () => ({ response: "should not run" }), limiter);
    if (missing === "AI") delete env.AI;
    else delete env.AI_GATEWAY_ID;

    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
      env
    });
    assert.equal(response.status, 503);
    assert.equal(dailyCalls.includes("global-daily"), false,
      "missing " + missing + " must not consume the global daily quota");
  }
});

test("fails closed when the AI Gateway ID is missing", async () => {
  let inferenceCalls = 0;
  const env = enabledEnv(async () => { inferenceCalls++; });
  delete env.AI_GATEWAY_ID;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env
  });
  assert.equal(response.status, 503);
  assert.equal(inferenceCalls, 0);
  assert.match((await response.json()).error, /gateway is not configured/i);
});

test("rejects an unauthenticated request before model inference", async () => {
  let calls = 0;
  const response = await secureOnRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { calls++; })
  });
  assert.equal(response.status, 401);
  assert.equal(calls, 0);
});

test("fails closed when Firebase verification is unavailable", async () => {
  let calls = 0;
  const response = await secureOnRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { calls++; })
  }, async () => { const error = new Error("network"); error.status = 503; throw error; });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
});

test("rejects an invalid Firebase identity before model inference", async () => {
  let calls = 0;
  const response = await secureOnRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { calls++; })
  }, async () => { const error = new Error("invalid"); error.status = 401; throw error; });
  assert.equal(response.status, 401);
  assert.equal(calls, 0);
});

test("logs useful redacted provider diagnostics without exposing them to learners", async () => {
  const originalError = console.error;
  let logged;
  console.error = value => { logged = value; };
  try {
    const providerError = new Error("403 denied for user@example.com from 203.0.113.8 https://provider.example/path Bearer abc.def.ghi abcdef0123456789abcdef0123456789");
    providerError.status = 403;
    providerError.code = "2054";
    const failed = await onRequestPost({
      request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
      env: enabledEnv(async () => { throw providerError; })
    });
    assert.equal(failed.status, 503);
    assert.doesNotMatch(await failed.text(), /403 denied|user@example.com|203\.0\.113\.8|provider\.example|abc\.def/);
    const diagnostic = JSON.parse(logged);
    assert.equal(diagnostic.event, "ai_tutor_inference_failed");
    assert.equal(diagnostic.status, 403);
    assert.equal(diagnostic.code, "2054");
    assert.match(diagnostic.safe_message, /403 denied/);
    assert.doesNotMatch(diagnostic.safe_message, /user@example.com|203\.0\.113\.8|provider\.example|abc\.def|abcdef0123456789/);
  } finally {
    console.error = originalError;
  }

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
    CF_PAGES_BRANCH: "ai-tutor-isolated",
    CF_PAGES_URL: previewDeploymentUrl,
    AI_TUTOR_ENABLED: "true",
    AI_TUTOR_FIREBASE_AUTH_ENABLED: "true",
    AI_TUTOR_PREVIEW_ENABLED: "true",
    AI_TUTOR_GLOBAL_DAILY_LIMIT: "25",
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
  assert.deepEqual(events, ["limiter", "limiter", "limiter", "inference"], "visitor, account, and global daily limiters must run before model inference");
});


test("fails closed when the required global daily request ceiling is missing or invalid", async () => {
  for (const value of [undefined, "0", "-1", "1001", "1.5", "not-a-number"]) {
    let inferenceCalls = 0;
    const env = enabledEnv(async () => { inferenceCalls++; });
    if (value === undefined) delete env.AI_TUTOR_GLOBAL_DAILY_LIMIT;
    else env.AI_TUTOR_GLOBAL_DAILY_LIMIT = value;
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
      env
    });
    assert.equal(response.status, 503);
    assert.equal(inferenceCalls, 0);
    assert.match((await response.json()).error, /daily usage protection/i);
  }
});

test("fails closed when the global daily limiter is unavailable", async () => {
  const limiter = {
    idFromName: name => name,
    get: name => ({
      fetch: async () => name === "global-daily"
        ? new Response("unavailable", { status: 503 })
        : Response.json({ allowed: true })
    })
  };
  let inferenceCalls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { inferenceCalls++; }, limiter)
  });
  assert.equal(response.status, 503);
  assert.equal(inferenceCalls, 0);
  assert.match((await response.json()).error, /daily usage protection/i);
});

test("blocks inference when the global daily request ceiling is reached", async () => {
  const limiter = {
    idFromName: name => name,
    get: name => ({
      fetch: async () => name === "global-daily"
        ? new Response(JSON.stringify({ allowed: false }), { status: 429, headers: { "retry-after": "43200" } })
        : Response.json({ allowed: true })
    })
  };
  let inferenceCalls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }),
    env: enabledEnv(async () => { inferenceCalls++; }, limiter)
  });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "43200");
  assert.equal(inferenceCalls, 0);
});


test("integrates real Firebase ID-token verification with the protected Tutor route", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const kid = "eme-route-integration-key";
  const jwk = { ...publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" };
  const issuedAt = Math.floor(Date.now() / 1000);
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  const header = encode({ alg: "RS256", typ: "JWT", kid });
  const claims = encode({
    iss: "https://securetoken.google.com/eme-learning-platform",
    aud: "eme-learning-platform",
    sub: "synthetic-route-user",
    iat: issuedAt,
    exp: issuedAt + 3600,
    auth_time: issuedAt,
    email_verified: true
  });
  const signingInput = header + "." + claims;
  const token = signingInput + "." + sign("RSA-SHA256", Buffer.from(signingInput), privateKey).toString("base64url");

  const originalFetch = globalThis.fetch;
  let accountLookupCalls = 0;
  globalThis.fetch = async (url, options = {}) => {
    if (String(url).startsWith("https://www.googleapis.com/service_accounts/")) {
      return Response.json({ keys: [jwk] }, { headers: { "cache-control": "public, max-age=3600" } });
    }
    if (String(url).startsWith("https://identitytoolkit.googleapis.com/")) {
      accountLookupCalls++;
      assert.equal(new URL(String(url)).searchParams.get("key"), "synthetic-test-api-key");
      assert.deepEqual(JSON.parse(options.body), { idToken: token });
      return Response.json({
        users: [{
          localId: "synthetic-route-user",
          emailVerified: true,
          disabled: false,
          validSince: String(issuedAt - 10)
        }]
      });
    }
    throw new Error("Unexpected network request in Firebase integration test");
  };

  let inferenceCalls = 0;
  try {
    const request = new Request(origin + "/api/ai-tutor", {
      method: "POST",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        "CF-Connecting-IP": "203.0.113.10",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ messages: [{ role: "user", content: "Explain voltage." }] })
    });
    const response = await secureOnRequestPost({
      request,
      env: enabledEnv(async () => {
        inferenceCalls++;
        return { response: "Synthetic authenticated response." };
      })
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).answer, "Synthetic authenticated response.");
    assert.equal(accountLookupCalls, 1, "Firebase account status must be checked server-side");
    assert.equal(inferenceCalls, 1, "only the verified synthetic identity may reach the stubbed inference function");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
