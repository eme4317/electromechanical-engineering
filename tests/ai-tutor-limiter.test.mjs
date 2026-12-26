import test from "node:test";
import assert from "node:assert/strict";
import { VisitorRateLimiter } from "../workers/ai-tutor-limiter/src/index.js";

function makeLimiter() {
  const values = new Map();
  const alarms = [];
  const storage = {
    get: async (key) => values.get(key),
    put: async (key, value) => values.set(key, structuredClone(value)),
    delete: async (key) => values.delete(key),
    setAlarm: async (time) => alarms.push(time)
  };
  return {
    limiter: new VisitorRateLimiter({ storage, blockConcurrencyWhile: (callback) => callback() }, {}),
    values,
    alarms
  };
}

async function check(limiter) {
  return limiter.fetch(new Request("https://limiter.internal/check", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "check" })
  }));
}

test("allows five requests and rejects the sixth within one fixed window", async () => {
  const { limiter, values, alarms } = makeLimiter();
  for (let i = 0; i < 5; i++) {
    const response = await check(limiter);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).allowed, true);
  }
  const blocked = await check(limiter);
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
  assert.equal(values.get("rate").count, 5);
  assert.equal(alarms.length, 1);
});

test("rejects invalid actions and non-POST requests", async () => {
  const { limiter, values } = makeLimiter();
  const method = await limiter.fetch(new Request("https://limiter.internal/check"));
  const action = await limiter.fetch(new Request("https://limiter.internal/check", {
    method: "POST",
    body: JSON.stringify({ action: "other" })
  }));
  assert.equal(method.status, 405);
  assert.equal(action.status, 400);
  assert.equal(values.has("rate"), false);
});

test("alarm removes expired visitor counter state", async () => {
  const { limiter, values } = makeLimiter();
  await check(limiter);
  assert.equal(values.has("rate"), true);
  await limiter.alarm();
  assert.equal(values.has("rate"), false);
});


test("serializes concurrent requests so no more than five are accepted", async () => {
  const values = new Map();
  let queue = Promise.resolve();
  const storage = {
    get: async (key) => values.get(key),
    put: async (key, value) => values.set(key, structuredClone(value)),
    delete: async (key) => values.delete(key),
    setAlarm: async () => {}
  };
  const ctx = {
    storage,
    blockConcurrencyWhile(callback) {
      const result = queue.then(callback);
      queue = result.catch(() => {});
      return result;
    }
  };
  const limiter = new VisitorRateLimiter(ctx, {});
  const responses = await Promise.all(Array.from({ length: 30 }, () => check(limiter)));
  const accepted = responses.filter(response => response.status === 200);
  const rejected = responses.filter(response => response.status === 429);

  assert.equal(accepted.length, 5);
  assert.equal(rejected.length, 25);
  assert.equal(values.get("rate").count, 5);
});
