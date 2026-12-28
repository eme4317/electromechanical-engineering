import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { VisitorRateLimiter } from "../workers/ai-tutor-limiter/src/index.js";

const productionWorkerConfig = JSON.parse(await readFile(
  new URL("../workers/ai-tutor-limiter/wrangler.jsonc", import.meta.url),
  "utf8"
));
const previewWorkerConfig = JSON.parse(await readFile(
  new URL("../workers/ai-tutor-limiter/wrangler.preview.jsonc", import.meta.url),
  "utf8"
));

test("Pages Preview and Production use distinct SQLite limiter Worker configurations", () => {
  assert.equal(productionWorkerConfig.name, "eme-ai-tutor-limiter");
  assert.equal(previewWorkerConfig.name, "eme-ai-tutor-limiter-preview");
  assert.notEqual(productionWorkerConfig.name, previewWorkerConfig.name);
  assert.equal(productionWorkerConfig.workers_dev, false);
  assert.equal(previewWorkerConfig.workers_dev, false);
  assert.equal(productionWorkerConfig.main, previewWorkerConfig.main);
  assert.equal(productionWorkerConfig.durable_objects.bindings[0].class_name, "VisitorRateLimiter");
  assert.equal(previewWorkerConfig.durable_objects.bindings[0].class_name, "VisitorRateLimiter");
  assert.ok(productionWorkerConfig.migrations.some(migration =>
    migration.new_sqlite_classes?.includes("VisitorRateLimiter")
  ));
  assert.ok(previewWorkerConfig.migrations.some(migration =>
    migration.new_sqlite_classes?.includes("VisitorRateLimiter")
  ));
  assert.equal(productionWorkerConfig.previews.durable_objects.bindings[0].name, "VISITOR_LIMITER");
  assert.equal(productionWorkerConfig.previews.durable_objects.bindings[0].class_name, "VisitorRateLimiter");
  assert.equal(Object.hasOwn(productionWorkerConfig.previews.durable_objects.bindings[0], "script_name"), false);
  assert.equal(Object.hasOwn(productionWorkerConfig.previews.durable_objects.bindings[0], "namespace_id"), false);
  assert.equal(Object.hasOwn(previewWorkerConfig, "previews"), false);
});

function makeLimiter() {
  const values = new Map();
  const alarms = [];
  const storage = {
    kv: {
      get: (key) => values.has(key) ? structuredClone(values.get(key)) : undefined,
      put: (key, value) => values.set(key, structuredClone(value)),
      delete: (key) => values.delete(key)
    },
    setAlarm: async (time) => alarms.push(time)
  };
  return {
    limiter: new VisitorRateLimiter({ storage }, {}),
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

test("atomically enforces the monthly ceiling under concurrent requests using SQLite synchronous KV", async () => {
  const values = new Map([["monthly-budget", { month: "2026-12", count: 99 }]]);
  const storage = {
    kv: {
      get: (key) => values.has(key) ? structuredClone(values.get(key)) : undefined,
      put: (key, value) => values.set(key, structuredClone(value)),
      delete: (key) => values.delete(key)
    },
    setAlarm: async () => {}
  };
  const limiter = new VisitorRateLimiter({ storage }, {});
  await withTime(Date.UTC(2026, 11, 27, 12), async () => {
    const responses = await Promise.all(Array.from({ length: 20 }, () => reserveMonthly(limiter)));
    assert.equal(responses.filter(response => response.status === 200).length, 1);
    assert.equal(responses.filter(response => response.status === 429).length, 19);
    assert.deepEqual(values.get("monthly-budget"), { month: "2026-12", count: 100 });
  });
});

test("fails closed for malformed or future visitor-rate state without overwriting it", async () => {
  const currentWindow = Math.floor(Date.UTC(2026, 11, 27, 12) / 60_000);
  const malformed = [
    { window: currentWindow, count: "5" },
    { window: currentWindow, count: -1 },
    { window: currentWindow, count: 6 },
    { window: "invalid", count: 1 },
    { window: currentWindow + 1, count: 0 }
  ];

  await withTime(Date.UTC(2026, 11, 27, 12), async () => {
    for (const state of malformed) {
      const { limiter, values } = makeLimiter();
      values.set("rate", structuredClone(state));
      const response = await check(limiter);
      assert.equal(response.status, 503);
      assert.deepEqual(values.get("rate"), state);
    }
  });
});

test("fails closed for malformed, excessive, or future monthly budget state", async () => {
  const malformed = [
    { month: "2026-12", count: "100" },
    { month: "2026-12", count: -1 },
    { month: "2026-12", count: 101 },
    { month: "not-a-month", count: 0 },
    { month: "2026-13", count: 0 },
    { month: "2027-01", count: 0 }
  ];

  await withTime(Date.UTC(2026, 11, 27, 12), async () => {
    for (const state of malformed) {
      const { limiter, values } = makeLimiter();
      values.set("monthly-budget", structuredClone(state));
      const response = await reserveMonthly(limiter);
      assert.equal(response.status, 503);
      assert.deepEqual(values.get("monthly-budget"), state);
    }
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

test("alarm preserves malformed visitor state instead of silently resetting the rate limit", async () => {
  const { limiter, values } = makeLimiter();
  const malformed = { window: 1, count: "corrupted" };
  values.set("rate", structuredClone(malformed));

  await withTime(180_000, async () => {
    await limiter.alarm();
    assert.deepEqual(values.get("rate"), malformed);
    const response = await check(limiter);
    assert.equal(response.status, 503);
    assert.deepEqual(values.get("rate"), malformed);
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

test("atomically enforces the five-request visitor limit under concurrent requests using SQLite synchronous KV", async () => {
  const values = new Map();
  const storage = {
    kv: {
      get: (key) => values.has(key) ? structuredClone(values.get(key)) : undefined,
      put: (key, value) => values.set(key, structuredClone(value)),
      delete: (key) => values.delete(key)
    },
    setAlarm: async () => {}
  };
  const limiter = new VisitorRateLimiter({ storage }, {});
  const responses = await Promise.all(Array.from({ length: 30 }, () => check(limiter)));
  const accepted = responses.filter(response => response.status === 200);
  const rejected = responses.filter(response => response.status === 429);

  assert.equal(accepted.length, 5);
  assert.equal(rejected.length, 25);
  assert.equal(values.get("rate").count, 5);
});
