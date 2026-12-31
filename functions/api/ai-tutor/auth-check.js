import { verifyFirebaseIdToken } from "../_firebase-auth.js";

const ALLOWED_BRANCH = "ai-tutor-isolated";
const PREVIEW_ORIGIN = "https://ai-tutor-isolated.electromechanical-engineering.pages.dev";
const SITE_ORIGIN = "https://electromechanical-engineering.pages.dev";

function allowedOriginFor(env) {
  const branch = typeof env?.CF_PAGES_BRANCH === "string" ? env.CF_PAGES_BRANCH.trim() : "";
  // Production identity checks require their own explicit opt-in. This is independent
  // of the production inference switch, which remains a separate release gate.
  if (branch === "main") {
    return env?.AI_TUTOR_ENABLED === "true" && env?.AI_TUTOR_FIREBASE_AUTH_ENABLED === "true"
      ? SITE_ORIGIN
      : null;
  }
  if (branch !== ALLOWED_BRANCH) return null;
  const deploymentUrl = typeof env?.CF_PAGES_URL === "string" ? env.CF_PAGES_URL.trim() : "";
  try {
    const parsed = new URL(deploymentUrl);
    return parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".electromechanical-engineering.pages.dev") &&
      parsed.origin === deploymentUrl
      ? PREVIEW_ORIGIN
      : null;
  } catch {
    return null;
  }
}

function json(data, status, origin = PREVIEW_ORIGIN) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": origin,
      "vary": "Origin",
      "x-content-type-options": "nosniff"
    }
  });
}

export async function onRequestOptions({ request, env }) {
  const allowedOrigin = allowedOriginFor(env);
  if (!allowedOrigin || request.headers.get("Origin") !== allowedOrigin) {
    return new Response(null, { status: 403 });
  }
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": allowedOrigin,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "Authorization",
      "access-control-max-age": "300",
      "vary": "Origin"
    }
  });
}

export async function onRequestGet({ request, env }, authenticate = verifyFirebaseIdToken) {
  const allowedOrigin = allowedOriginFor(env);
  const reply = (data, status) => json(data, status, allowedOrigin);
  const requestOrigin = request.headers.get("Origin");
  let urlOrigin = "";
  try { urlOrigin = new URL(request.url).origin; } catch {}
  // Same-origin GET fetches may omit the Origin header. Validate the request URL
  // host instead, while rejecting any explicitly supplied foreign Origin.
  if (!allowedOrigin || urlOrigin !== allowedOrigin ||
      (requestOrigin !== null && requestOrigin !== allowedOrigin)) {
    return new Response(null, { status: 403 });
  }

  // This endpoint verifies identity only; it never invokes AI inference or consumes AI usage quotas.
  // Production access is separately gated by the explicit Firebase-auth enablement flag above.
  const declaredLength = request.headers.get("content-length");
  const hasUnexpectedBody = request.body !== null ||
    (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) !== 0));
  if (request.headers.has("content-type") || hasUnexpectedBody) {
    return reply({ error: "This endpoint does not accept a request body." }, 400);
  }

  const authorization = request.headers.get("Authorization") || "";
  if (!/^Bearer [A-Za-z0-9._~-]{1,8192}$/.test(authorization)) {
    return reply({ error: "Sign in with your EME account and try again." }, 401);
  }

  const ip = request.headers.get("CF-Connecting-IP");
  const secret = env?.AI_TUTOR_IP_HASH_SECRET;
  const limiterNamespace = env?.AI_TUTOR_LIMITER;
  if (!ip || typeof secret !== "string" || secret.length < 32 ||
      !limiterNamespace || typeof limiterNamespace.idFromName !== "function" ||
      typeof limiterNamespace.get !== "function") {
    return reply({ error: "Account verification is temporarily unavailable.", code: "AUTH_CHECK_CONFIG" }, 503);
  }

  try {
    const key = await crypto.subtle.importKey(
      "raw", new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("auth-check:" + ip));
    const visitorKey = "auth-" + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    const limiter = limiterNamespace.get(limiterNamespace.idFromName(visitorKey));
    const limited = await limiter.fetch("https://ai-tutor-limiter.internal/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "check" })
    });
    if (limited.status === 429) {
      return new Response(JSON.stringify({ error: "Too many verification attempts. Please try again shortly." }), {
        status: 429,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
          "access-control-allow-origin": allowedOrigin,
          "vary": "Origin",
          "retry-after": limited.headers.get("retry-after") || "60",
          "x-content-type-options": "nosniff"
        }
      });
    }
    if (!limited.ok) return reply({ error: "Account verification is temporarily unavailable.", code: "AUTH_CHECK_LIMITER_HTTP" }, 503);
    const limitResult = await limited.json();
    if (limitResult?.allowed !== true) return reply({ error: "Account verification is temporarily unavailable.", code: "AUTH_CHECK_LIMITER_DENIED" }, 503);
  } catch {
    return reply({ error: "Account verification is temporarily unavailable.", code: "AUTH_CHECK_LIMITER_EXCEPTION" }, 503);
  }

  try {
    await authenticate(request, env);
    return reply({ verified: true }, 200);
  } catch (error) {
    if (error?.status === 401) {
      return reply({ verified: false, error: "Your EME account could not be verified. Sign in again and confirm your email address." }, 401);
    }
    return reply({ error: "Account verification is temporarily unavailable. Please try again later.", code: "AUTH_CHECK_FIREBASE_UNAVAILABLE" }, 503);
  }
}
