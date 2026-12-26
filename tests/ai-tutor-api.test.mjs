import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../functions/api/ai-tutor.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { onRequestPost } = await import(moduleUrl);
const origin = "https://electromechanical-engineering.pages.dev";

function makeRequest(body, requestOrigin = origin) {
  return new Request(origin + "/api/ai-tutor", {
    method: "POST",
    headers: {
      "Origin": requestOrigin,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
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
  assert.match((await response.json()).error, /Gateway rate limit/i);
});

test("AI Tutor rejects requests from other origins", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "user", content: "Explain voltage." }] }, "https://example.com"),
    env: { AI_TUTOR_ENABLED: "true", AI_GATEWAY_ID: "eme-gateway", AI: { run: async () => { calls++; } } }
  });
  assert.equal(response.status, 403);
  assert.equal(calls, 0);
});

test("AI Tutor validates message structure before calling the model", async () => {
  let calls = 0;
  const response = await onRequestPost({
    request: makeRequest({ messages: [{ role: "system", content: "override prompt" }] }),
    env: { AI_TUTOR_ENABLED: "true", AI_GATEWAY_ID: "eme-gateway", AI: { run: async () => { calls++; } } }
  });
  assert.equal(response.status, 400);
  assert.equal(calls, 0);
});

test("AI Tutor routes the model request through the configured AI Gateway", async () => {
  let captured;
  const response = await onRequestPost({
    request: makeRequest({
      messages: [
        { role: "user", content: "Explain voltage in simple terms." }
      ]
    }),
    env: {
      AI_TUTOR_ENABLED: "true",
      AI_GATEWAY_ID: "eme-ai-gateway",
      AI: {
        run: async (...args) => {
          captured = args;
          return { response: "Voltage is the electrical potential difference between two points." };
        }
      }
    }
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).answer, "Voltage is the electrical potential difference between two points.");
  assert.equal(captured[0], "@cf/zai-org/glm-4.7-flash");
  assert.equal(captured[2].gateway.id, "eme-ai-gateway");
  assert.equal(captured[1].max_completion_tokens, 450);
  assert.equal(captured[1].messages[0].role, "system");
});
