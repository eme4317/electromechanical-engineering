import { env } from "cloudflare:workers";
import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";

function limiterStub(name) {
  const id = env.VISITOR_LIMITER.idFromName(name);
  return env.VISITOR_LIMITER.get(id);
}

function request(action, extra = {}) {
  return new Request("https://limiter.internal/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, ...extra })
  });
}

async function call(stub, action, extra = {}) {
  return stub.fetch(request(action, extra));
}

describe("EME AI Tutor Durable Object runtime", () => {
  it("persists the five-request visitor limit and rejects request six", async () => {
    const stub = limiterStub("runtime-visitor-five-limit");

    for (let i = 0; i < 5; i++) {
      const response = await call(stub, "check");
      expect(response.status).toBe(200);
      expect((await response.json()).allowed).toBe(true);
    }

    const blocked = await call(stub, "check");
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);

    await runInDurableObject(stub, async (_instance, state) => {
      expect(await state.storage.get("rate")).toMatchObject({ count: 5 });
    });
  });

  it("serializes concurrent visitor requests without exceeding five accepted requests", async () => {
    const stub = limiterStub("runtime-visitor-concurrency");
    const responses = await Promise.all(
      Array.from({ length: 30 }, () => call(stub, "check"))
    );

    expect(responses.filter(response => response.status === 200)).toHaveLength(5);
    expect(responses.filter(response => response.status === 429)).toHaveLength(25);

    await runInDurableObject(stub, async (_instance, state) => {
      expect(await state.storage.get("rate")).toMatchObject({ count: 5 });
    });
  });

  it("enforces and persists the shared daily ceiling", async () => {
    const stub = limiterStub("runtime-global-daily-ceiling");

    for (let i = 0; i < 25; i++) {
      const response = await call(stub, "daily-check", { limit: 25 });
      expect(response.status).toBe(200);
      expect((await response.json()).allowed).toBe(true);
    }

    const blocked = await call(stub, "daily-check", { limit: 25 });
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);

    await runInDurableObject(stub, async (_instance, state) => {
      const daily = await state.storage.get("daily");
      expect(daily.count).toBe(25);
      expect(daily.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  it("serializes concurrent daily checks at the shared ceiling", async () => {
    const stub = limiterStub("runtime-global-daily-concurrency");
    const responses = await Promise.all(
      Array.from({ length: 40 }, () => call(stub, "daily-check", { limit: 25 }))
    );

    expect(responses.filter(response => response.status === 200)).toHaveLength(25);
    expect(responses.filter(response => response.status === 429)).toHaveLength(15);

    await runInDurableObject(stub, async (_instance, state) => {
      expect(await state.storage.get("daily")).toMatchObject({ count: 25 });
    });
  });

  it("preserves visitor and daily counters across Durable Object eviction", async () => {
    const stub = limiterStub("runtime-storage-recovery");
    const consumeStatus = async (action, extra = {}) => {
      const response = await call(stub, action, extra);
      const status = response.status;
      await response.arrayBuffer();
      return status;
    };

    expect(await consumeStatus("check")).toBe(200);
    expect(await consumeStatus("daily-check", { limit: 25 })).toBe(200);

    await evictDurableObject(stub);

    expect(await consumeStatus("check")).toBe(200);
    expect(await consumeStatus("daily-check", { limit: 25 })).toBe(200);
    await runInDurableObject(stub, async (_instance, state) => {
      expect(await state.storage.get("rate")).toMatchObject({ count: 2 });
      expect(await state.storage.get("daily")).toMatchObject({ count: 2 });
    });
  });

  it("fails closed when persisted daily state is corrupt", async () => {
    const stub = limiterStub("runtime-corrupt-daily-state");
    await runInDurableObject(stub, async (_instance, state) => {
      await state.storage.put("daily", {
        day: new Date().toISOString().slice(0, 10),
        count: "twenty-five"
      });
    });

    const response = await call(stub, "daily-check", { limit: 25 });
    expect(response.status).toBe(503);
  });

  it("fails closed when persisted visitor state is corrupt", async () => {
    const stub = limiterStub("runtime-corrupt-visitor-state");

    await runInDurableObject(stub, async (_instance, state) => {
      await state.storage.put("rate", {
        window: Math.floor(Date.now() / 60_000),
        count: "five"
      });
    });

    const response = await call(stub, "check");
    expect(response.status).toBe(503);
  });

  it("runs the real Durable Object alarm and removes expired visitor state", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-30T12:00:00.000Z"));
      const stub = limiterStub("runtime-alarm-expiry");
      expect((await call(stub, "check")).status).toBe(200);

      vi.setSystemTime(new Date("2026-12-30T12:03:00.000Z"));
      expect(await runDurableObjectAlarm(stub)).toBe(true);

      await runInDurableObject(stub, async (_instance, state) => {
        expect(await state.storage.get("rate")).toBeUndefined();
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
