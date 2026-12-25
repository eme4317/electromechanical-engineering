import {
  createRemoteJWKSet,
  jwtVerify,
} from "jose";

const FIREBASE_JWKS_URL = new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
);
const firebaseJwks = createRemoteJWKSet(FIREBASE_JWKS_URL);
const MAX_PROFILE_BODY_BYTES = 2048;

class FirebaseAccountCheckUnavailable extends Error {}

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
    "access-control-allow-methods": "GET, POST, OPTIONS",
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

  if (url.pathname !== "/api/me" && url.pathname !== "/api/me/profile") {
    return json({ error: "Not found." }, 404, headers);
  }

  if (!["GET", "POST"].includes(request.method)) {
    return json({ error: "Method not allowed." }, 405, { ...headers, allow: "GET, POST, OPTIONS" });
  }

  if (!env.FIREBASE_PROJECT_ID || !env.DB) {
    return json({ error: "Backend is not configured." }, 503, headers);
  }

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

  try {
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
