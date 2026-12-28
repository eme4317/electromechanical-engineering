const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;
const MAX_MONTHLY_INFERENCES = 100;

function currentUtcMonth(now) {
  return new Date(now).toISOString().slice(0, 7);
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidUtcMonth(value) {
  return typeof value === "string" && /^\\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function secondsUntilNextUtcMonth(now) {
  const date = new Date(now);
  return Math.max(1, Math.ceil((Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) - now) / 1000));
}

function unavailableState() {
  return Response.json(
    { allowed: false, error: "Limiter state is invalid." },
    { status: 503, headers: { "cache-control": "no-store" } }
  );
}

export class VisitorRateLimiter {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    if (request.method !== "POST") {
      return Response.json({ error: "Method not allowed." }, { status: 405 });
    }

    let input;
    try {
      input = await request.json();
    } catch {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    if (input?.action === "reserve-monthly-inference") {
      return this.reserveMonthlyInference();
    }
    if (input?.action !== "check") {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    // This class is explicitly SQLite-backed. Its synchronous KV operations
    // execute atomically without yielding the Durable Object event loop.
    // Do not wrap normal requests in blockConcurrencyWhile().
    const storage = this.ctx.storage.kv;
    const now = Date.now();
    const currentWindow = Math.floor(now / WINDOW_MS);
    const stored = storage.get("rate");

    if (stored !== undefined) {
      if (
        !isRecord(stored) ||
        !Number.isSafeInteger(stored.window) ||
        stored.window < 0 ||
        !Number.isInteger(stored.count) ||
        stored.count < 0 ||
        stored.count > MAX_REQUESTS ||
        stored.window > currentWindow
      ) {
        return unavailableState();
      }
    }

    const isNewWindow = stored === undefined || stored.window < currentWindow;
    const state = isNewWindow
      ? { window: currentWindow, count: 0 }
      : stored;

    if (state.count >= MAX_REQUESTS) {
      const retryAfter = Math.max(1, Math.ceil(((currentWindow + 1) * WINDOW_MS - now) / 1000));
      return Response.json(
        { allowed: false, retryAfter },
        { status: 429, headers: { "retry-after": String(retryAfter), "cache-control": "no-store" } }
      );
    }

    state.count += 1;
    storage.put("rate", state);
    if (isNewWindow) {
      await this.ctx.storage.setAlarm((currentWindow + 2) * WINDOW_MS);
    }

    return Response.json(
      { allowed: true, remaining: MAX_REQUESTS - state.count },
      { headers: { "cache-control": "no-store" } }
    );
  }

  async reserveMonthlyInference() {
    const storage = this.ctx.storage.kv;
    const now = Date.now();
    const month = currentUtcMonth(now);
    const stored = storage.get("monthly-budget");

    if (stored !== undefined) {
      if (
        !isRecord(stored) ||
        !isValidUtcMonth(stored.month) ||
        !Number.isInteger(stored.count) ||
        stored.count < 0 ||
        stored.count > MAX_MONTHLY_INFERENCES ||
        stored.month > month
      ) {
        return unavailableState();
      }
    }

    const state = stored?.month === month
      ? stored
      : { month, count: 0 };

    if (state.count >= MAX_MONTHLY_INFERENCES) {
      const retryAfter = secondsUntilNextUtcMonth(now);
      return Response.json(
        { allowed: false, retryAfter, reason: "monthly-budget-exhausted" },
        { status: 429, headers: { "retry-after": String(retryAfter), "cache-control": "no-store" } }
      );
    }

    state.count += 1;
    storage.put("monthly-budget", state);
    return Response.json(
      { allowed: true, remaining: MAX_MONTHLY_INFERENCES - state.count },
      { headers: { "cache-control": "no-store" } }
    );
  }

  async alarm() {
    const storage = this.ctx.storage.kv;
    const stored = storage.get("rate");
    const currentWindow = Math.floor(Date.now() / WINDOW_MS);

    // Never erase malformed or future state automatically: doing so could
    // silently reset a rate limit. Requests will fail closed until repaired.
    if (
      isRecord(stored) &&
      Number.isSafeInteger(stored.window) &&
      stored.window >= 0 &&
      Number.isInteger(stored.count) &&
      stored.count >= 0 &&
      stored.count <= MAX_REQUESTS &&
      stored.window < currentWindow
    ) {
      storage.delete("rate");
    }
  }
}

export default {
  async fetch() {
    return new Response("Not found", { status: 404 });
  }
};
