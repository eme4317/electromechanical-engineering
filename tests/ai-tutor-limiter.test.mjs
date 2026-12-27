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

async function reserveMonthly(limiter) {
  return limiter.fetch(new Request("https://limiter.internal/budget", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "reserve-monthly-inference" })
  }));
}

function withTime(now, callback) {
  const originalNow = Date.now;
  Date.now = () => now;
  return Promise.resolve()
    .then(callback)
    .finally(() => { Date.now = originalNow; });
}

test("enforces a global monthly inference ceiling and resets only at the next UTC month", async () => {
  const { limiter, values } = makeLimiter();
  await withTime(Date.UTC(2026, 11, 27, 12), async () => {
    for (let i = 0; i < 100; i++) {
      const response = await reserveMonthly(limiter);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).allowed, true);
    }
    const blocked = await reserveMonthly(limiter);
    assert.equal(blocked.status, 429);
    assert.equal((await blocked.json()).reason, "monthly-budget-exhausted");
    assert.ok(Number(blocked.headers.get("retry-after")) > 0);
    assert.deepEqual(values.get("monthly-budget"), { month: "2026-12", count: 100 });
  });
  await withTime(Date.UTC(2027, 0, 1, 0, 0), async () => {
    const nextMonth = await reserveMonthly(limiter);
    assert.equal(nextMonth.status, 200);
    assert.deepEqual(values.get("monthly-budget"), { month: "2027-01", count: 1 });
  });
});

test("serializes concurrent monthly reservations so the global ceiling cannot be exceeded", async () => {
  const values = new Map([["monthly-budget", { month: "2026-12", count: 99 }]]);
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
  await withTime(Date.UTC(2026, 11, 27, 12), async () => {
    const responses = await Promise.all(Array.from({ length: 20 }, () => reserveMonthly(limiter)));
    assert.equal(responses.filter(response => response.status === 200).length, 1);
    assert.equal(responses.filter(response => response.status === 429).length, 19);
    assert.deepEqual(values.get("monthly-budget"), { month: "2026-12", count: 100 });
  });
});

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
  await withTime(60_000, async () => {
    await check(limiter);
    assert.equal(values.has("rate"), true);
  });
  await withTime(180_000, async () => {
    await limiter.alarm();
    assert.equal(values.has("rate"), false);
  });
});

test("a stale cleanup alarm preserves a newer window counter and its five-request limit", async () => {
  const { limiter, values } = makeLimiter();
  await withTime(60_000, async () => {
    await check(limiter);
    assert.deepEqual(values.get("rate"), { window: 1, count: 1 });
  });

  await withTime(120_000, async () => {
    for (let i = 0; i < 3; i++) {
      const response = await check(limiter);
      assert.equal(response.status, 200);
    }
    assert.deepEqual(values.get("rate"), { window: 2, count: 3 });

    // Simulate an already-dispatched alarm from the previous window.
    await limiter.alarm();
    assert.deepEqual(values.get("rate"), { window: 2, count: 3 });

    assert.equal((await check(limiter)).status, 200);
    assert.equal((await check(limiter)).status, 200);
    const sixth = await check(limiter);
    assert.equal(sixth.status, 429);
    assert.deepEqual(values.get("rate"), { window: 2, count: 5 });
  });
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
