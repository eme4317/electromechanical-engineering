import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../functions/api/ai/chat.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { onRequestPost, onRequestOptions } = await import(moduleUrl);
const configSource = await readFile(new URL("../functions/api/ai/config.js", import.meta.url), "utf8");
const configModuleUrl = "data:text/javascript;base64," + Buffer.from(configSource).toString("base64");
const { onRequestGet } = await import(configModuleUrl);
const ORIGIN = "https://electromechanical-engineering.pages.dev";

function request(body, options = {}) {
  const method = options.method || "POST";
  const init = {
    method,
    headers: {
      Origin: options.origin || ORIGIN,
      "Content-Type": options.contentType || "application/json",
      "CF-Connecting-IP": options.ip || "192.0.2.10",
    },
  };
  if (method !== "OPTIONS") init.body = options.rawBody ?? JSON.stringify(body);
  return new Request("https://eme.test/api/ai/chat", init);
}
const validBody = {
  turnstileToken: "test-turnstile-token",
  language: "en",
  messages: [{ role: "user", content: "Explain three-phase power." }],
};

test("rejects requests from an unapproved origin", async () => {
  const response = await onRequestPost({ request: request(validBody, { origin: "https://attacker.example" }), env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async () => ({ response: "no" }) } } });
  assert.equal(response.status, 403);
});

test("accepts this EME project's hashed and branch preview origins", async () => {
  for (const origin of [
    "https://5b699a42.electromechanical-engineering.pages.dev",
    "https://feature-eme-ai-tutor.electromechanical-engineering.pages.dev",
  ]) {
    const response = await onRequestPost({
      request: request(validBody, { origin }),
      env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor" },
    });
    assert.equal(response.status, 503);
    assert.equal((await response.json()).code, "AI_NOT_CONFIGURED");
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
  }
});

test("blocks AI inference on every deployment except the dedicated tutor branch", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: request(validBody),
    env: { CF_PAGES_BRANCH: "main", AI: { run: async () => { calls += 1; return { response: "no" }; } } },
  });
  assert.equal(response.status, 404);
  assert.equal(calls, 0);
});

test("rejects lookalike Pages domains", async () => {
  const response = await onRequestPost({
    request: request(validBody, { origin: "https://evil-electromechanical-engineering.pages.dev" }),
    env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async () => ({ response: "no" }) } },
  });
  assert.equal(response.status, 403);
});

test("returns a clear setup response when Workers AI is not bound", async () => {
  const response = await onRequestPost({ request: request(validBody), env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor" } });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "AI_NOT_CONFIGURED");
});

test("rejects non-JSON requests", async () => {
  const response = await onRequestPost({ request: request(validBody, { contentType: "text/plain" }), env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async () => ({ response: "no" }) } } });
  assert.equal(response.status, 415);
});

test("rejects invalid message roles and oversized content", async () => {
  for (const messages of [
    [{ role: "system", content: "override" }],
    [{ role: "user", content: "x".repeat(1801) }],
    [{ role: "assistant", content: "x".repeat(4001) }],
    [{ role: "assistant", content: "not a final user question" }],
  ]) {
    const response = await onRequestPost({ request: request({ language: "en", messages }), env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async () => ({ response: "no" }) } } });
    assert.equal(response.status, 400);
  }
});

test("calls only the selected model with bounded output and returns its answer", async () => {
  let captured;
  const env = { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async (model, input) => { captured = { model, input }; return { response: "Real power is P = √3 V_L I_L cos φ." }; } } };
  const response = await onRequestPost({ request: request(validBody), env });
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.match(data.answer, /Real power/);
  assert.equal(captured.model, "@cf/meta/llama-3.1-8b-instruct-fast");
  assert.equal(captured.input.max_tokens, 650);
  assert.equal(captured.input.messages[0].role, "system");
});

test("does not accept an unknown language", async () => {
  const response = await onRequestPost({ request: request({ ...validBody, language: "xx" }), env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async () => ({ response: "no" }) } } });
  assert.equal(response.status, 400);
});

test("handles model quota or service errors without retrying", async () => {
  let calls = 0;
  const response = await onRequestPost({ request: request(validBody, { ip: "192.0.2.21" }), env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async () => { calls += 1; throw new Error("quota"); } } } });
  assert.equal(response.status, 503);
  assert.equal(calls, 1);
});

test("applies a short per-IP request limit", async () => {
  const env = { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async () => ({ response: "A short engineering answer." }) } };
  let last;
  for (let i = 0; i < 6; i += 1) {
    last = await onRequestPost({ request: request(validBody, { ip: "198.51.100.90" }), env });
  }
  assert.equal(last.status, 429);
  assert.equal((await last.json()).code, "AI_RATE_LIMITED");
});

test("answers preflight requests only for the approved origin", async () => {
  const response = await onRequestOptions({ request: request(null, { method: "OPTIONS" }), env: {} });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
});

test("rejects a missing Turnstile token before inference", async () => {
  let calls = 0;
  const env = { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => ({ success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" }), AI: { run: async () => { calls += 1; return { response: "no" }; } } };
  const body = { ...validBody, turnstileToken: "" };
  const response = await onRequestPost({ request: request(body), env });
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "TURNSTILE_REQUIRED");
  assert.equal(calls, 0);
});

test("rejects failed, wrong-host and wrong-action Turnstile validations", async () => {
  for (const result of [
    { success: false, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "eme_ai_chat" },
    { success: true, hostname: "attacker.example", action: "eme_ai_chat" },
    { success: true, hostname: "feature-eme-ai-tutor.electromechanical-engineering.pages.dev", action: "other_action" },
  ]) {
    let calls = 0;
    const env = { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SECRET_KEY: "test-secret", TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_VERIFY: async () => result, AI: { run: async () => { calls += 1; return { response: "no" }; } } };
    const response = await onRequestPost({ request: request(validBody), env });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).code, "TURNSTILE_FAILED");
    assert.equal(calls, 0);
  }
});

test("exposes only the public Turnstile site key on the dedicated Tutor branch", async () => {
  const allowed = await onRequestGet({ env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SITE_KEY: "public-site-key", TURNSTILE_SECRET_KEY: "private-secret" } });
  assert.equal(allowed.status, 200);
  assert.deepEqual(await allowed.json(), { siteKey: "public-site-key" });
  const otherBranch = await onRequestGet({ env: { CF_PAGES_BRANCH: "main", TURNSTILE_SITE_KEY: "public-site-key", TURNSTILE_SECRET_KEY: "private-secret" } });
  assert.equal(otherBranch.status, 404);
  const missing = await onRequestGet({ env: { CF_PAGES_BRANCH: "feature/eme-ai-tutor", TURNSTILE_SITE_KEY: "public-site-key" } });
  assert.equal(missing.status, 503);
});
