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

function withTime(now, callback) {
  const originalNow = Date.now;
  Date.now = () => now;
  return Promise.resolve()
    .then(callback)
    .finally(() => { Date.now = originalNow; });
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


async function dailyCheck(limiter, limit) {
  return limiter.fetch(new Request("https://limiter.internal/daily-check", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "daily-check", limit })
  }));
}

test("enforces a shared daily request ceiling and returns the UTC reset delay", async () => {
  const { limiter, values } = makeLimiter();
  await withTime(Date.parse("2026-12-30T12:00:00.000Z"), async () => {
    assert.equal((await dailyCheck(limiter, 2)).status, 200);
    assert.equal((await dailyCheck(limiter, 2)).status, 200);
    const blocked = await dailyCheck(limiter, 2);
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get("retry-after")) > 0);
    assert.deepEqual(values.get("daily"), { day: "2026-12-30", count: 2 });
  });
});

test("daily request ceiling resets at UTC midnight", async () => {
  const { limiter, values } = makeLimiter();
  await withTime(Date.parse("2026-12-30T23:59:59.000Z"), async () => {
    assert.equal((await dailyCheck(limiter, 1)).status, 200);
    assert.equal((await dailyCheck(limiter, 1)).status, 429);
  });
  await withTime(Date.parse("2026-12-31T00:00:00.000Z"), async () => {
    const response = await dailyCheck(limiter, 1);
    assert.equal(response.status, 200);
    assert.deepEqual(values.get("daily"), { day: "2026-12-31", count: 1 });
  });
});

test("rejects missing, invalid, or excessive daily limits without consuming quota", async () => {
  const { limiter, values } = makeLimiter();
  for (const limit of [undefined, 0, -1, 1001, 1.5, "5"]) {
    const response = await dailyCheck(limiter, limit);
    assert.equal(response.status, 400);
  }
  assert.equal(values.has("daily"), false);
});

test("serializes concurrent daily checks so the global ceiling cannot be exceeded", async () => {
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
  const responses = await Promise.all(Array.from({ length: 30 }, () => dailyCheck(limiter, 7)));
  assert.equal(responses.filter(response => response.status === 200).length, 7);
  assert.equal(responses.filter(response => response.status === 429).length, 23);
  assert.deepEqual(values.get("daily"), {
    day: new Date().toISOString().slice(0, 10),
    count: 7
  });
});


test("fails closed when persisted daily usage state is malformed", async () => {
  const { limiter, values } = makeLimiter();
  values.set("daily", { day: new Date().toISOString().slice(0, 10), count: "0" });
  const response = await dailyCheck(limiter, 10);
  assert.equal(response.status, 503);
  assert.equal(values.get("daily").count, "0");
});

test("fails closed when persisted visitor rate state is malformed", async () => {
  const { limiter, values } = makeLimiter();
  values.set("rate", { window: Math.floor(Date.now() / 60_000), count: "0" });
  const response = await check(limiter);
  assert.equal(response.status, 503);
  assert.equal(values.get("rate").count, "0");
});


test("fails closed for impossible or future persisted UTC days", async () => {
  const { limiter, values } = makeLimiter();
  await withTime(Date.parse("2026-12-30T12:00:00.000Z"), async () => {
    for (const day of ["2026-02-30", "2026-12-31"]) {
      values.set("daily", { day, count: 0 });
      const response = await dailyCheck(limiter, 10);
      assert.equal(response.status, 503);
      assert.deepEqual(values.get("daily"), { day, count: 0 });
    }
  });
});
