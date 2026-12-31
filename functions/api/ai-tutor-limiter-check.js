const PRODUCTION_ORIGIN = "https://electromechanical-engineering.pages.dev";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

function previewOrigin(env) {
  const branch = typeof env?.CF_PAGES_BRANCH === "string" ? env.CF_PAGES_BRANCH.trim() : "";
  const deploymentUrl = typeof env?.CF_PAGES_URL === "string" ? env.CF_PAGES_URL.trim() : "";
  if (!branch || branch === "main") return null;
  try {
    const parsed = new URL(deploymentUrl);
    if (parsed.protocol !== "https:" ||
        !parsed.hostname.endsWith(".electromechanical-engineering.pages.dev") ||
        parsed.origin !== deploymentUrl ||
        parsed.origin === PRODUCTION_ORIGIN) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export async function onRequestPost({ request, env }) {
  // This diagnostic is deliberately preview-only and cannot be enabled on production.
  const allowedOrigin = previewOrigin(env);
  if (!allowedOrigin || env?.AI_TUTOR_LIMITER_DIAGNOSTICS_ENABLED !== "true") {
    return new Response("Not found", { status: 404 });
  }
  if (request.headers.get("Origin") !== allowedOrigin) {
    return json({ error: "Origin not allowed." }, 403);
  }

  const visitorIp = request.headers.get("cf-connecting-ip");
  const hashSecret = env?.AI_TUTOR_IP_HASH_SECRET;
  if (!visitorIp || typeof hashSecret !== "string" || hashSecret.length < 32) {
    return json({ error: "Visitor verification is unavailable." }, 503);
  }
  if (!env?.AI_TUTOR_LIMITER || typeof env.AI_TUTOR_LIMITER.idFromName !== "function") {
    return json({ error: "Visitor limiter binding is unavailable." }, 503);
  }

  try {
    const hmacKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(hashSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const digest = await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(visitorIp));
    const visitorKey = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    const limiterId = env.AI_TUTOR_LIMITER.idFromName(visitorKey);
    const limiter = env.AI_TUTOR_LIMITER.get(limiterId);
    const result = await limiter.fetch("https://ai-tutor-limiter.internal/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "check" })
    });

    if (result.status === 429) {
      return json({ allowed: false, message: "Limiter reached its test quota." }, 429);
    }
    if (!result.ok) return json({ error: "Visitor limiter check failed." }, 503);

    const payload = await result.json();
    if (payload?.allowed !== true || !Number.isInteger(payload.remaining)) {
      return json({ error: "Visitor limiter returned an invalid response." }, 503);
    }
    return json({ ok: true, limiter: "reachable", allowed: true, remaining: payload.remaining });
  } catch {
    return json({ error: "Visitor limiter check failed." }, 503);
  }
}
