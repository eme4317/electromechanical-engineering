import {
  createRemoteJWKSet,
  jwtVerify,
} from "jose";

const FIREBASE_JWKS_URL = new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
);
const firebaseJwks = createRemoteJWKSet(FIREBASE_JWKS_URL);
const MAX_PROFILE_BODY_BYTES = 2048;

export class FirebaseAccountCheckUnavailable extends Error {
  constructor(message) {
    super(message);
    this.name = "FirebaseAccountCheckUnavailable";
  }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = env.ALLOWED_ORIGIN;
  if (!origin || !allowed || origin !== allowed) return {};
  return {
    "access-control-allow-origin": allowed,
    "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
    "access-control-allow-headers": "Authorization, Content-Type",
    "access-control-max-age": "600",
    "vary": "Origin",
  };
}

export async function verifyFirebaseIdToken(token, projectId, jwks = firebaseJwks, apiKey, fetchImpl = fetch) {
  if (!projectId || typeof projectId !== "string" || projectId.length > 128) {
    throw new Error("Firebase project configuration is missing.");
  }

  const { payload } = await jwtVerify(token, jwks, {
    algorithms: ["RS256"],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
    requiredClaims: ["sub", "iat", "exp", "auth_time", "email_verified"],
    maxTokenAge: "1h",
  });

  if (
    typeof payload.sub !== "string" ||
    payload.sub.length < 1 ||
    payload.sub.length > 128 ||
    payload.email_verified !== true ||
    !Number.isInteger(payload.auth_time) ||
    payload.auth_time > Math.floor(Date.now() / 1000) + 60
  ) {
    throw new Error("Firebase token claims are invalid.");
  }

  if (!apiKey || typeof apiKey !== "string" || apiKey.length > 256) {
    throw new Error("Firebase Web API key is not configured.");
  }

  let lookupResponse;
  try {
    lookupResponse = await fetchImpl(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken: token }),
        signal: AbortSignal.timeout(5000),
      },
    );
  } catch {
    throw new FirebaseAccountCheckUnavailable("Firebase account status service is unreachable.");
  }

  if (!lookupResponse.ok) {
    if ([400, 401, 403].includes(lookupResponse.status)) {
      throw new Error("Firebase account is invalid, disabled, or no longer authorized.");
    }
    throw new FirebaseAccountCheckUnavailable("Firebase account status service is unavailable.");
  }

  let accountData;
  try {
    accountData = await lookupResponse.json();
  } catch {
    throw new FirebaseAccountCheckUnavailable("Firebase account status response is invalid.");
  }
  const account = Array.isArray(accountData.users) ? accountData.users[0] : null;
  const validSince = Number(account?.validSince);

  if (
    !account ||
    account.localId !== payload.sub ||
    account.disabled === true ||
    account.emailVerified !== true ||
    !Number.isFinite(validSince) ||
    payload.auth_time < validSince
  ) {
    throw new Error("Firebase account is disabled, unverified, or token has been revoked.");
  }

  return { uid: payload.sub, authTime: payload.auth_time };
}

async function createRateLimitKey(secret, scope, identifier) {
  if (typeof secret !== "string" || secret.length < 32 || secret.length > 512) {
    throw new Error("Rate-limit key secret is not configured.");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(identifier)),
  );
  const digest = Array.from(signature, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${scope}:${digest}`;
}

async function enforceRateLimit(binding, key, headers, delta = 1) {
  if (!binding || typeof binding.limit !== "function") {
    return json({ error: "Rate limiting is temporarily unavailable." }, 503, headers);
  }
  try {
    const result = await binding.limit({ key, delta });
    if (!result || typeof result.success !== "boolean") {
      throw new Error("Invalid rate-limit response.");
    }
    if (!result.success) {
      return json(
        { error: "Too many requests. Please wait before trying again." },
        429,
        { ...headers, "retry-after": "60" },
      );
    }
    return null;
  } catch {
    return json({ error: "Rate limiting is temporarily unavailable." }, 503, headers);
  }
}

function bearerToken(request) {
  const value = request.headers.get("Authorization") || "";
  const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(value);
  return match ? match[1] : null;
}

async function readProfileBody(request) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_PROFILE_BODY_BYTES) return null;
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_PROFILE_BODY_BYTES) return null;

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;

  const allowedKeys = new Set(["display_name", "preferred_language"]);
  if (Object.keys(body).some((key) => !allowedKeys.has(key))) return null;

  const displayName = body.display_name ?? "";
  const language = body.preferred_language ?? "en";
  if (typeof displayName !== "string" || displayName.trim().length > 80) return null;
  if (!["en", "om"].includes(language)) return null;

  return { displayName: displayName.trim(), language };
}

async function readJsonObject(request, maxBytes = MAX_PROFILE_BODY_BYTES) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > maxBytes) return null;
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > maxBytes) return null;
  try {
    const body = JSON.parse(raw);
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

function validResourceKey(value) {
  return typeof value === "string" &&
    value.length >= 1 &&
    value.length <= 160 &&
    /^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(value);
}

function boundedLimit(value, fallback = 50, maximum = 100) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? Math.min(parsed, maximum) : fallback;
}

async function handleLearnerRecords(request, env, uid, url, headers) {
  const path = url.pathname;
  const reply = (data, status = 200, extraHeaders = {}) => json(data, status, { ...headers, ...extraHeaders });
  const now = new Date().toISOString();

  if (path === "/api/me/progress") {
    if (request.method === "GET") {
      const limit = boundedLimit(url.searchParams.get("limit"));
      const result = await env.DB.prepare(
        "SELECT resource_key, status, completed_at, created_at, updated_at FROM lesson_progress WHERE user_id = ?1 ORDER BY updated_at DESC LIMIT ?2",
      ).bind(uid, limit).all();
      return reply({ progress: result.results || [] });
    }
    if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405, { allow: "GET, POST" });
    const body = await readJsonObject(request);
    if (!body || Object.keys(body).some((key) => !["resource_key", "status"].includes(key)) ||
      !validResourceKey(body.resource_key) ||
      !["not_started", "in_progress", "completed"].includes(body.status)) {
      return reply({ error: "Invalid lesson progress data." }, 400);
    }
    const completedAt = body.status === "completed" ? now : null;
    await env.DB.prepare(
      "INSERT INTO lesson_progress (id, user_id, resource_key, status, completed_at, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6) ON CONFLICT(user_id, resource_key) DO UPDATE SET status = excluded.status, completed_at = excluded.completed_at, updated_at = excluded.updated_at",
    ).bind(crypto.randomUUID(), uid, body.resource_key, body.status, completedAt, now).run();
    return reply({ saved: true }, 200);
  }

  if (path === "/api/me/bookmarks") {
    if (request.method === "GET") {
      const limit = boundedLimit(url.searchParams.get("limit"));
      const result = await env.DB.prepare(
        "SELECT resource_key, created_at FROM bookmarks WHERE user_id = ?1 ORDER BY created_at DESC LIMIT ?2",
      ).bind(uid, limit).all();
      return reply({ bookmarks: result.results || [] });
    }
    if (request.method === "POST") {
      const body = await readJsonObject(request);
      if (!body || Object.keys(body).some((key) => key !== "resource_key") || !validResourceKey(body.resource_key)) {
        return reply({ error: "Invalid bookmark data." }, 400);
      }
      await env.DB.prepare(
        "INSERT OR IGNORE INTO bookmarks (id, user_id, resource_key, created_at) VALUES (?1, ?2, ?3, ?4)",
      ).bind(crypto.randomUUID(), uid, body.resource_key, now).run();
      return reply({ saved: true }, 200);
    }
    if (request.method === "DELETE") {
      const resourceKey = url.searchParams.get("resource_key");
      if (!validResourceKey(resourceKey)) return reply({ error: "Valid resource_key is required." }, 400);
      await env.DB.prepare(
        "DELETE FROM bookmarks WHERE user_id = ?1 AND resource_key = ?2",
      ).bind(uid, resourceKey).run();
      return reply({ deleted: true }, 200);
    }
    return reply({ error: "Method not allowed." }, 405, { allow: "GET, POST, DELETE" });
  }

  if (path === "/api/me/assessments") {
    if (request.method === "GET") {
      const limit = boundedLimit(url.searchParams.get("limit"), 20, 50);
      const result = await env.DB.prepare(
        "SELECT id, assessment_key, score, total_questions, submitted_at FROM assessment_attempts WHERE user_id = ?1 ORDER BY submitted_at DESC LIMIT ?2",
      ).bind(uid, limit).all();
      return reply({ attempts: result.results || [] });
    }
    if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405, { allow: "GET, POST" });
    const body = await readJsonObject(request);
    if (!body || Object.keys(body).some((key) => !["assessment_key", "score", "total_questions"].includes(key)) ||
      !validResourceKey(body.assessment_key) ||
      !Number.isInteger(body.score) ||
      !Number.isInteger(body.total_questions) ||
      body.total_questions < 1 ||
      body.total_questions > 200 ||
      body.score < 0 ||
      body.score > body.total_questions) {
      return reply({ error: "Invalid assessment attempt data." }, 400);
    }
    await env.DB.prepare(
      "INSERT INTO assessment_attempts (id, user_id, assessment_key, score, total_questions, submitted_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
    ).bind(crypto.randomUUID(), uid, body.assessment_key, body.score, body.total_questions, now).run();
    return reply({ saved: true }, 201);
  }

  return reply({ error: "Not found." }, 404);
}

export async function handleRequest(request, env, authenticate = verifyFirebaseIdToken) {
  const headers = corsHeaders(request, env);

  if (request.method === "OPTIONS") {
    if (request.headers.get("Origin") && !headers["access-control-allow-origin"]) {
      return json({ error: "Origin not allowed." }, 403);
    }
    return new Response(null, { status: 204, headers });
  }

  const url = new URL(request.url);
  if (url.pathname === "/health" && request.method === "GET") {
    return json({ status: "ok", service: "eme-learning-api-prototype" }, 200, headers);
  }

  const learnerRecordPaths = [
    "/api/me/progress",
    "/api/me/bookmarks",
    "/api/me/assessments",
  ];
  if (!["/api/me", "/api/me/profile", ...learnerRecordPaths].includes(url.pathname)) {
    return json({ error: "Not found." }, 404, headers);
  }

  if (!["GET", "POST", "DELETE"].includes(request.method)) {
    return json({ error: "Method not allowed." }, 405, { ...headers, allow: "GET, POST, DELETE, OPTIONS" });
  }

  if (!env.FIREBASE_PROJECT_ID || !env.DB) {
    return json({ error: "Backend is not configured." }, 503, headers);
  }

  if (
    !env.AUTH_IP_LIMITER || typeof env.AUTH_IP_LIMITER.limit !== "function" ||
    !env.LEARNER_UID_LIMITER || typeof env.LEARNER_UID_LIMITER.limit !== "function" ||
    typeof env.RATE_LIMIT_KEY_SECRET !== "string" || env.RATE_LIMIT_KEY_SECRET.length < 32
  ) {
    return json({ error: "Rate limiting is not configured." }, 503, headers);
  }

  const clientIp = request.headers.get("CF-Connecting-IP");
  if (!clientIp || clientIp.length > 128) {
    return json({ error: "Rate limiting is temporarily unavailable." }, 503, headers);
  }
  let ipRateLimitKey;
  try {
    ipRateLimitKey = await createRateLimitKey(env.RATE_LIMIT_KEY_SECRET, "auth-ip", clientIp);
  } catch {
    return json({ error: "Rate limiting is temporarily unavailable." }, 503, headers);
  }
  const ipLimitResponse = await enforceRateLimit(
    env.AUTH_IP_LIMITER,
    ipRateLimitKey,
    headers,
  );
  if (ipLimitResponse) return ipLimitResponse;

  const token = bearerToken(request);
  if (!token) return json({ error: "Authentication required." }, 401, headers);

  let identity;
  try {
    identity = await authenticate(token, env.FIREBASE_PROJECT_ID, firebaseJwks, env.FIREBASE_WEB_API_KEY);
  } catch (error) {
    if (error instanceof FirebaseAccountCheckUnavailable) {
      return json({ error: "Authentication status service is temporarily unavailable." }, 503, headers);
    }
    return json({ error: "Invalid or expired authentication token." }, 401, headers);
  }

  const uid = identity?.uid;
  if (typeof uid !== "string" || !uid || uid.length > 128) {
    return json({ error: "Invalid authentication identity." }, 401, headers);
  }

  const learnerLimitResponse = await enforceRateLimit(
    env.LEARNER_UID_LIMITER,
    `learner:${uid}`,
    headers,
    request.method === "GET" ? 1 : 2,
  );
  if (learnerLimitResponse) return learnerLimitResponse;

  try {
    if (learnerRecordPaths.includes(url.pathname)) {
      return await handleLearnerRecords(request, env, uid, url, headers);
    }
    if (url.pathname === "/api/me" && request.method !== "GET") {
      return json({ error: "Method not allowed." }, 405, { ...headers, allow: "GET, OPTIONS" });
    }
    if (url.pathname === "/api/me/profile" && request.method !== "POST") {
      return json({ error: "Method not allowed." }, 405, { ...headers, allow: "POST, OPTIONS" });
    }
    if (request.method === "GET") {
      const profile = await env.DB.prepare(
        "SELECT user_id, display_name, preferred_language, created_at, updated_at FROM learner_profiles WHERE user_id = ?1",
      ).bind(uid).first();
      return json({ profile: profile || null }, 200, headers);
    }

    const profile = await readProfileBody(request);
    if (!profile) return json({ error: "Invalid profile data." }, 400, headers);

    const now = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO learner_profiles (user_id, display_name, preferred_language, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?4) ON CONFLICT(user_id) DO UPDATE SET display_name = excluded.display_name, preferred_language = excluded.preferred_language, updated_at = excluded.updated_at",
    ).bind(uid, profile.displayName, profile.language, now).run();

    return json({ saved: true }, 200, headers);
  } catch {
    return json({ error: "The learning service is temporarily unavailable." }, 503, headers);
  }
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
};
