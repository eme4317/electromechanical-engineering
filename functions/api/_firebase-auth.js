/**
 * Firebase ID-token verification for the EME AI Tutor Pages Function.
 * Uses Google's published Firebase Secure Token JWKs and Firebase account lookup.
 * No service-account credential or third-party package is required.
 */
const FIREBASE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
// These are the existing Firebase Web app's public configuration values.
// A Firebase Web API key is not a service-account secret; it is already present
// in the browser client configuration. Environment variables may override them.
const DEFAULT_FIREBASE_PROJECT_ID = "eme-learning-platform";
const DEFAULT_FIREBASE_WEB_API_KEY = "AIzaSyAWTOa9tWqJ-MzdISqmCpvBU9ovys0v_dI";
const MAX_TOKEN_AGE_SECONDS = 60 * 60;
let jwksCache = null;

export class FirebaseAuthError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.name = "FirebaseAuthError";
    this.status = status;
  }
}

function decodeBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new FirebaseAuthError("Invalid Firebase token.");
  }
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  try {
    const binary = atob(padded);
    return Uint8Array.from(binary, character => character.charCodeAt(0));
  } catch {
    throw new FirebaseAuthError("Invalid Firebase token.");
  }
}

function decodeJsonPart(value) {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(decodeBase64Url(value)));
  } catch (error) {
    if (error instanceof FirebaseAuthError) throw error;
    throw new FirebaseAuthError("Invalid Firebase token.");
  }
}

async function loadJwks(fetchImpl, forceRefresh = false) {
  if (forceRefresh) jwksCache = null;
  if (jwksCache && jwksCache.expiresAt > Date.now()) return jwksCache.keys;

  let response;
  try {
    response = await fetchImpl(FIREBASE_JWKS_URL, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5000)
    });
  } catch {
    throw new FirebaseAuthError("Authentication verification is temporarily unavailable.", 503);
  }
  if (!response.ok) {
    throw new FirebaseAuthError("Authentication verification is temporarily unavailable.", 503);
  }

  let body;
  try {
    body = await response.json();
  } catch {
    throw new FirebaseAuthError("Authentication verification is temporarily unavailable.", 503);
  }
  if (!Array.isArray(body?.keys) || body.keys.length === 0) {
    throw new FirebaseAuthError("Authentication verification is temporarily unavailable.", 503);
  }

  const cacheControl = response.headers.get("cache-control") || "";
  const maxAge = Number(cacheControl.match(/(?:^|,)\s*max-age=(\d+)/i)?.[1]);
  const ttl = Number.isFinite(maxAge) && maxAge > 0
    ? Math.min(maxAge, 86400)
    : 3600;
  jwksCache = { keys: body.keys, expiresAt: Date.now() + ttl * 1000 };
  return body.keys;
}

function parseBearerToken(request) {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(header);
  if (!match || match[1].length > 8192) {
    throw new FirebaseAuthError("Sign in with a verified EME account to use the AI Tutor.");
  }
  return match[1];
}

export async function verifyFirebaseIdToken(request, env, fetchImpl = fetch) {
  const projectId = typeof env?.FIREBASE_PROJECT_ID === "string" && env.FIREBASE_PROJECT_ID.trim()
    ? env.FIREBASE_PROJECT_ID.trim()
    : DEFAULT_FIREBASE_PROJECT_ID;
  const apiKey = typeof env?.FIREBASE_WEB_API_KEY === "string" && env.FIREBASE_WEB_API_KEY.trim()
    ? env.FIREBASE_WEB_API_KEY.trim()
    : DEFAULT_FIREBASE_WEB_API_KEY;
  if (!projectId || !apiKey) {
    throw new FirebaseAuthError("Authentication is not configured.", 503);
  }

  const token = parseBearerToken(request);
  const parts = token.split(".");
  if (parts.length !== 3) throw new FirebaseAuthError("Invalid Firebase token.");

  const protectedHeader = decodeJsonPart(parts[0]);
  const claims = decodeJsonPart(parts[1]);
  if (protectedHeader?.alg !== "RS256" || typeof protectedHeader.kid !== "string" ||
      !protectedHeader.kid || protectedHeader.kid.length > 256) {
    throw new FirebaseAuthError("Invalid Firebase token.");
  }

  const now = Math.floor(Date.now() / 1000);
  if (claims?.iss !== `https://securetoken.google.com/${projectId}` ||
      claims?.aud !== projectId ||
      typeof claims.sub !== "string" || claims.sub.length < 1 || claims.sub.length > 128 ||
      !Number.isInteger(claims.iat) || !Number.isInteger(claims.exp) ||
      !Number.isInteger(claims.auth_time) ||
      claims.exp <= now || claims.iat > now + 60 ||
      now - claims.iat > MAX_TOKEN_AGE_SECONDS ||
      claims.auth_time > now + 60 ||
      claims.email_verified !== true) {
    throw new FirebaseAuthError("Your EME account session is invalid or your email is not verified.");
  }

  let keys = await loadJwks(fetchImpl);
  let jwk = keys.find(key => key?.kid === protectedHeader.kid && key?.kty === "RSA");
  if (!jwk) {
    // A cached key set can briefly lag Google's signing-key rotation. Refresh once.
    keys = await loadJwks(fetchImpl, true);
    jwk = keys.find(key => key?.kid === protectedHeader.kid && key?.kty === "RSA");
  }
  if (!jwk) throw new FirebaseAuthError("Authentication verification is temporarily unavailable.", 503);

  let signatureValid = false;
  try {
    const publicKey = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const signingInput = new TextEncoder().encode(parts[0] + "." + parts[1]);
    signatureValid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      publicKey,
      decodeBase64Url(parts[2]),
      signingInput
    );
  } catch {
    throw new FirebaseAuthError("Invalid Firebase token.");
  }
  if (!signatureValid) throw new FirebaseAuthError("Invalid Firebase token.");

  let accountResponse;
  try {
    accountResponse = await fetchImpl(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken: token }),
        signal: AbortSignal.timeout(5000)
      }
    );
  } catch {
    throw new FirebaseAuthError("Account verification is temporarily unavailable.", 503);
  }

  if (!accountResponse.ok) {
    if ([400, 401, 403].includes(accountResponse.status)) {
      throw new FirebaseAuthError("Your EME account session is no longer valid.");
    }
    throw new FirebaseAuthError("Account verification is temporarily unavailable.", 503);
  }

  let accountData;
  try {
    accountData = await accountResponse.json();
  } catch {
    throw new FirebaseAuthError("Account verification is temporarily unavailable.", 503);
  }
  const account = Array.isArray(accountData?.users) ? accountData.users[0] : null;
  const validSince = Number(account?.validSince);
  if (!account || account.localId !== claims.sub || account.disabled === true ||
      account.emailVerified !== true || !Number.isFinite(validSince) ||
      claims.auth_time < validSince) {
    throw new FirebaseAuthError("Your EME account is disabled, unverified, or signed out.");
  }

  return { uid: claims.sub };
}
