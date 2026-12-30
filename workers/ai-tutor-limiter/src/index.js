const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;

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

    if (input?.action === "daily-check") {
      const limit = input.limit;
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) {
        return Response.json({ error: "Invalid daily limit." }, { status: 400 });
      }

      return this.ctx.blockConcurrencyWhile(async () => {
        const now = Date.now();
        const day = new Date(now).toISOString().slice(0, 10);
        const stored = await this.ctx.storage.get("daily");
        const state = stored?.day === day
          ? stored
          : { day, count: 0 };

        if (state.count >= limit) {
          const nextUtcDay = Date.parse(day + "T00:00:00.000Z") + 86_400_000;
          const retryAfter = Math.max(1, Math.ceil((nextUtcDay - now) / 1000));
          return Response.json(
            { allowed: false, retryAfter },
            { status: 429, headers: { "retry-after": String(retryAfter), "cache-control": "no-store" } }
          );
        }

        state.count += 1;
        await this.ctx.storage.put("daily", state);
        return Response.json(
          { allowed: true, remaining: limit - state.count },
          { headers: { "cache-control": "no-store" } }
        );
      });
    }

    if (input?.action !== "check") {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    return this.ctx.blockConcurrencyWhile(async () => {
      const now = Date.now();
      const currentWindow = Math.floor(now / WINDOW_MS);
      const stored = await this.ctx.storage.get("rate");
      const isNewWindow = stored?.window !== currentWindow;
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
      await this.ctx.storage.put("rate", state);
      // One alarm per active window is enough; avoid an extra SQLite write per request.
      if (isNewWindow) {
        await this.ctx.storage.setAlarm((currentWindow + 2) * WINDOW_MS);
      }

      return Response.json(
        { allowed: true, remaining: MAX_REQUESTS - state.count },
        { headers: { "cache-control": "no-store" } }
      );
    });
  }

  async alarm() {
    // Serialize cleanup with fetch and preserve counters for the current or a newer window.
    await this.ctx.blockConcurrencyWhile(async () => {
      const stored = await this.ctx.storage.get("rate");
      const currentWindow = Math.floor(Date.now() / WINDOW_MS);
      if (!stored || !Number.isInteger(stored.window) || stored.window < currentWindow) {
        await this.ctx.storage.delete("rate");
      }
    });
  }
}

export default {
  async fetch() {
    return new Response("Not found", { status: 404 });
  }
};