import test from "node:test";
import assert from "node:assert/strict";
import {
  exportJWK,
  generateKeyPair,
  SignJWT,
  createLocalJWKSet,
} from "jose";
import { FirebaseAccountCheckUnavailable, handleRequest, verifyFirebaseIdToken } from "../src/index.js";

const PROJECT = "eme-test-project";
const ISSUER = `https://securetoken.google.com/${PROJECT}`;

async function makeVerifier() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = await exportJWK(publicKey);
  jwk.kid = "eme-test-key";
  jwk.alg = "RS256";
  jwk.use = "sig";
  const keySet = createLocalJWKSet({ keys: [jwk] });

  async function token(overrides = {}, options = {}) {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      sub: "synthetic-alice",
      auth_time: now,
      email_verified: true,
      ...overrides,
    };
    let builder = new SignJWT(payload)
      .setProtectedHeader({ alg: "RS256", kid: "eme-test-key", typ: "JWT" })
      .setIssuer(options.issuer || ISSUER)
      .setAudience(options.audience || PROJECT)
      .setIssuedAt(now)
      .setExpirationTime(options.expiration || "1h");
    return builder.sign(privateKey);
  }
  return { keySet, token };
}


function testRateLimiter() {
  return { async limit() { return { success: true }; } };
}

function testEnv(db, extra = {}) {
  return {
    DB: db,
    FIREBASE_PROJECT_ID: PROJECT,
    AUTH_IP_LIMITER: testRateLimiter(),
    LEARNER_UID_LIMITER: testRateLimiter(),
    RATE_LIMIT_KEY_SECRET: "synthetic-test-secret-with-at-least-32-bytes",
    ...extra,
  };
}

function testRequest(url, init = {}) {
  const headers = new Headers(init.headers || {});
  if (!headers.has("CF-Connecting-IP")) headers.set("CF-Connecting-IP", "203.0.113.10");
  return new Request(url, { ...init, headers });
}

function fakeDb() {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      return {
        bind(...values) {
          calls.push({ sql, values });
          return {
            async first() {
              return { user_id: values[0], display_name: "Alice", preferred_language: "en" };
            },
            async run() {
              return { success: true };
            },
            async all() {
              return { results: [] };
            },
          };
        },
      };
    },
  };
}

test("accepts a valid Firebase-shaped ID token and returns its subject", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token();
  const result = await verifyFirebaseIdToken(
    token,
    PROJECT,
    verifier.keySet,
    "synthetic-web-api-key",
    async () => new Response(JSON.stringify({
      users: [{
        localId: "synthetic-alice",
        emailVerified: true,
        disabled: false,
        validSince: String(Math.floor(Date.now() / 1000) - 10),
      }],
    }), { status: 200 }),
  );
  assert.equal(result.uid, "synthetic-alice");
});

test("rejects a token revoked before its authentication time", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token();
  await assert.rejects(() => verifyFirebaseIdToken(
    token,
    PROJECT,
    verifier.keySet,
    "synthetic-web-api-key",
    async () => new Response(JSON.stringify({
      users: [{
        localId: "synthetic-alice",
        emailVerified: true,
        disabled: false,
        validSince: String(Math.floor(Date.now() / 1000) + 5),
      }],
    }), { status: 200 }),
  ));
});

test("rejects a disabled Firebase account", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token();
  await assert.rejects(() => verifyFirebaseIdToken(
    token,
    PROJECT,
    verifier.keySet,
    "synthetic-web-api-key",
    async () => new Response(JSON.stringify({
      users: [{
        localId: "synthetic-alice",
        emailVerified: true,
        disabled: true,
        validSince: String(Math.floor(Date.now() / 1000) - 10),
      }],
    }), { status: 200 }),
  ));
});

test("rejects an ID token with the wrong audience", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token({}, { audience: "another-project" });
  await assert.rejects(() => verifyFirebaseIdToken(token, PROJECT, verifier.keySet));
});

test("rejects an ID token with the wrong issuer", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token({}, { issuer: "https://attacker.example" });
  await assert.rejects(() => verifyFirebaseIdToken(token, PROJECT, verifier.keySet));
});

test("rejects an expired ID token", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token({}, { expiration: Math.floor(Date.now() / 1000) - 10 });
  await assert.rejects(() => verifyFirebaseIdToken(token, PROJECT, verifier.keySet));
});

test("rejects an email address that has not been verified", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token({ email_verified: false });
  await assert.rejects(() => verifyFirebaseIdToken(token, PROJECT, verifier.keySet));
});

test("rejects a token without Firebase auth_time", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token({ auth_time: undefined });
  await assert.rejects(() => verifyFirebaseIdToken(token, PROJECT, verifier.keySet));
});

test("private profile endpoint rejects missing bearer token", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me");
  const response = await handleRequest(request, testEnv(db));
  assert.equal(response.status, 401);
  assert.equal(db.calls.length, 0);
});

test("profile read is scoped to the verified identity", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me", {
    headers: { Authorization: "Bearer synthetic-valid-token" },
  });
  const response = await handleRequest(
    request,
    testEnv(db),
    async () => ({ uid: "synthetic-alice" }),
  );
  assert.equal(response.status, 200);
  assert.match(db.calls[0].sql, /WHERE user_id = \?1/);
  assert.deepEqual(db.calls[0].values, ["synthetic-alice"]);
});

test("profile write ignores no spoofed identity because user_id is not accepted", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/profile", {
    method: "POST",
    headers: {
      Authorization: "Bearer synthetic-valid-token",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_id: "synthetic-bob",
      display_name: "Alice",
      preferred_language: "en",
    }),
  });
  const response = await handleRequest(
    request,
    testEnv(db),
    async () => ({ uid: "synthetic-alice" }),
  );
  assert.equal(response.status, 400);
  assert.equal(db.calls.length, 0);
});

test("profile write uses verified identity, not a browser-supplied user ID", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/profile", {
    method: "POST",
    headers: {
      Authorization: "Bearer synthetic-valid-token",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ display_name: "Alice", preferred_language: "om" }),
  });
  const response = await handleRequest(
    request,
    testEnv(db),
    async () => ({ uid: "synthetic-alice" }),
  );
  assert.equal(response.status, 200);
  assert.equal(db.calls[0].values[0], "synthetic-alice");
  assert.match(db.calls[0].sql, /ON CONFLICT\(user_id\) DO UPDATE/);
});

test("rejects unsupported language and oversized display name", async () => {
  const db = fakeDb();
  const auth = async () => ({ uid: "synthetic-alice" });
  const env = testEnv(db);
  for (const body of [
    { display_name: "Alice", preferred_language: "xx" },
    { display_name: "A".repeat(81), preferred_language: "en" },
  ]) {
    const request = testRequest("https://api.example.test/api/me/profile", {
      method: "POST",
      headers: { Authorization: "Bearer test", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const response = await handleRequest(request, env, auth);
    assert.equal(response.status, 400);
  }
  assert.equal(db.calls.length, 0);
});

test("lesson progress is written only for the verified learner", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/progress", {
    method: "POST",
    headers: { Authorization: "Bearer test", "Content-Type": "application/json" },
    body: JSON.stringify({ resource_key: "motor-basics", status: "completed" }),
  });
  const response = await handleRequest(request, testEnv(db), async () => ({ uid: "synthetic-alice" }));
  assert.equal(response.status, 200);
  assert.equal(db.calls[0].values[1], "synthetic-alice");
  assert.match(db.calls[0].sql, /ON CONFLICT\(user_id, resource_key\)/);
});

test("invalid lesson progress is rejected before database access", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/progress", {
    method: "POST",
    headers: { Authorization: "Bearer test", "Content-Type": "application/json" },
    body: JSON.stringify({ resource_key: "../private", status: "completed" }),
  });
  const response = await handleRequest(request, testEnv(db), async () => ({ uid: "synthetic-alice" }));
  assert.equal(response.status, 400);
  assert.equal(db.calls.length, 0);
});

test("bookmark deletion is scoped to the verified learner", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/bookmarks?resource_key=motor-basics", {
    method: "DELETE",
    headers: { Authorization: "Bearer test" },
  });
  const response = await handleRequest(request, testEnv(db), async () => ({ uid: "synthetic-alice" }));
  assert.equal(response.status, 200);
  assert.match(db.calls[0].sql, /DELETE FROM bookmarks WHERE user_id = \?1 AND resource_key = \?2/);
  assert.deepEqual(db.calls[0].values, ["synthetic-alice", "motor-basics"]);
});

test("assessment attempts reject impossible scores", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/assessments", {
    method: "POST",
    headers: { Authorization: "Bearer test", "Content-Type": "application/json" },
    body: JSON.stringify({ assessment_key: "electrical-foundations", score: 12, total_questions: 10 }),
  });
  const response = await handleRequest(request, testEnv(db), async () => ({ uid: "synthetic-alice" }));
  assert.equal(response.status, 400);
  assert.equal(db.calls.length, 0);
});

test("assessment attempts are saved under the verified learner ID", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/assessments", {
    method: "POST",
    headers: { Authorization: "Bearer test", "Content-Type": "application/json" },
    body: JSON.stringify({ assessment_key: "electrical-foundations", score: 8, total_questions: 10 }),
  });
  const response = await handleRequest(request, testEnv(db), async () => ({ uid: "synthetic-alice" }));
  assert.equal(response.status, 201);
  assert.equal(db.calls[0].values[1], "synthetic-alice");
});

test("learner record listing is scoped to the verified learner ID", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/progress", {
    headers: { Authorization: "Bearer test" },
  });
  const response = await handleRequest(request, testEnv(db), async () => ({ uid: "synthetic-alice" }));
  assert.equal(response.status, 200);
  assert.match(db.calls[0].sql, /WHERE user_id = \?1/);
  assert.equal(db.calls[0].values[0], "synthetic-alice");
});

test("allowed origin receives CORS headers on learner record responses", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me/progress", {
    headers: {
      Authorization: "Bearer test",
      Origin: "https://electromechanical-engineering.pages.dev",
    },
  });
  const response = await handleRequest(
    request,
    testEnv(db, { ALLOWED_ORIGIN: "https://electromechanical-engineering.pages.dev" }),
    async () => ({ uid: "synthetic-alice" }),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://electromechanical-engineering.pages.dev");
});

test("health endpoint works without database or auth configuration", async () => {
  const response = await handleRequest(testRequest("https://api.example.test/health"), {});
  assert.equal(response.status, 200);
});

test("rejects unapproved cross-origin requests", async () => {
  const request = testRequest("https://api.example.test/api/me", {
    method: "OPTIONS",
    headers: { Origin: "https://evil.example" },
  });
  const response = await handleRequest(request, { ALLOWED_ORIGIN: "https://electromechanical-engineering.pages.dev" });
  assert.equal(response.status, 403);
});


test("Firebase account lookup network failure is classified as unavailable", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token();
  await assert.rejects(
    () => verifyFirebaseIdToken(
      token,
      PROJECT,
      verifier.keySet,
      "synthetic-web-api-key",
      async () => { throw new Error("synthetic network failure"); },
    ),
    { name: "FirebaseAccountCheckUnavailable" },
  );
});

test("Firebase account lookup server errors are classified as unavailable", async () => {
  const verifier = await makeVerifier();
  const token = await verifier.token();
  await assert.rejects(
    () => verifyFirebaseIdToken(
      token,
      PROJECT,
      verifier.keySet,
      "synthetic-web-api-key",
      async () => new Response("temporary upstream failure", { status: 503 }),
    ),
    { name: "FirebaseAccountCheckUnavailable" },
  );
});

test("Firebase account status outage returns 503 and never accesses learner data", async () => {
  const db = fakeDb();
  const request = testRequest("https://api.example.test/api/me", {
    headers: { Authorization: "Bearer synthetic-valid-token" },
  });
  const response = await handleRequest(
    request,
    testEnv(db),
    async () => { throw new FirebaseAccountCheckUnavailable("synthetic outage"); },
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "Authentication status service is temporarily unavailable.",
  });
  assert.equal(db.calls.length, 0);
});


function fakeRateLimiter(success = true, shouldThrow = false) {
  const calls = [];
  return {
    calls,
    async limit(input) {
      calls.push(input);
      if (shouldThrow) throw new Error("synthetic rate-limit outage");
      return { success };
    },
  };
}

function rateLimitEnv(db, authLimiter, learnerLimiter) {
  return {
    DB: db,
    FIREBASE_PROJECT_ID: PROJECT,
    AUTH_IP_LIMITER: authLimiter,
    LEARNER_UID_LIMITER: learnerLimiter,
    RATE_LIMIT_KEY_SECRET: "synthetic-test-secret-with-at-least-32-bytes",
  };
}

test("pre-auth IP rate limit rejects before Firebase authentication or D1 access", async () => {
  const db = fakeDb();
  const authLimiter = fakeRateLimiter(false);
  const learnerLimiter = fakeRateLimiter(true);
  let authenticated = false;
  const response = await handleRequest(
    testRequest("https://api.example.test/api/me", {
      headers: { "CF-Connecting-IP": "203.0.113.10", Authorization: "Bearer test" },
    }),
    rateLimitEnv(db, authLimiter, learnerLimiter),
    async () => { authenticated = true; return { uid: "synthetic-alice" }; },
  );
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(authLimiter.calls[0].key, /^auth-ip:[0-9a-f]{64}$/);
  assert.equal(authLimiter.calls[0].key.includes("203.0.113.10"), false);
  assert.equal(authenticated, false);
  assert.equal(authLimiter.calls.length, 1);
  assert.equal(db.calls.length, 0);
});

test("learner UID rate limit rejects after authentication but before D1 access", async () => {
  const db = fakeDb();
  const authLimiter = fakeRateLimiter(true);
  const learnerLimiter = fakeRateLimiter(false);
  const response = await handleRequest(
    testRequest("https://api.example.test/api/me", {
      headers: { "CF-Connecting-IP": "203.0.113.10", Authorization: "Bearer test" },
    }),
    rateLimitEnv(db, authLimiter, learnerLimiter),
    async () => ({ uid: "synthetic-alice" }),
  );
  assert.equal(response.status, 429);
  assert.equal(learnerLimiter.calls[0].key, "learner:synthetic-alice");
  assert.equal(learnerLimiter.calls[0].delta, 1);
  assert.equal(db.calls.length, 0);
});

test("learner write operations consume twice the rate-limit weight of reads", async () => {
  const db = fakeDb();
  const authLimiter = fakeRateLimiter(true);
  const learnerLimiter = fakeRateLimiter(true);
  const response = await handleRequest(
    testRequest("https://api.example.test/api/me/profile", {
      method: "POST",
      headers: {
        "CF-Connecting-IP": "203.0.113.10",
        Authorization: "Bearer test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ display_name: "Alice", preferred_language: "en" }),
    }),
    rateLimitEnv(db, authLimiter, learnerLimiter),
    async () => ({ uid: "synthetic-alice" }),
  );
  assert.equal(response.status, 200);
  assert.equal(learnerLimiter.calls[0].delta, 2);
  assert.equal(db.calls.length, 1);
});

test("missing rate-limit bindings fail closed before authentication", async () => {
  const db = fakeDb();
  let authenticated = false;
  const response = await handleRequest(
    testRequest("https://api.example.test/api/me", {
      headers: { "CF-Connecting-IP": "203.0.113.10", Authorization: "Bearer test" },
    }),
    { DB: db, FIREBASE_PROJECT_ID: PROJECT },
    async () => { authenticated = true; return { uid: "synthetic-alice" }; },
  );
  assert.equal(response.status, 503);
  assert.equal(authenticated, false);
  assert.equal(db.calls.length, 0);
});

test("rate-limit service errors fail closed before Firebase authentication", async () => {
  const db = fakeDb();
  const authLimiter = fakeRateLimiter(true, true);
  const learnerLimiter = fakeRateLimiter(true);
  let authenticated = false;
  const response = await handleRequest(
    testRequest("https://api.example.test/api/me", {
      headers: { "CF-Connecting-IP": "203.0.113.10", Authorization: "Bearer test" },
    }),
    rateLimitEnv(db, authLimiter, learnerLimiter),
    async () => { authenticated = true; return { uid: "synthetic-alice" }; },
  );
  assert.equal(response.status, 503);
  assert.equal(authenticated, false);
  assert.equal(db.calls.length, 0);
});

test("learner rate-limit service errors fail closed before D1 access", async () => {
  const db = fakeDb();
  const authLimiter = fakeRateLimiter(true);
  const learnerLimiter = fakeRateLimiter(true, true);
  const response = await handleRequest(
    testRequest("https://api.example.test/api/me", {
      headers: { "CF-Connecting-IP": "203.0.113.10", Authorization: "Bearer test" },
    }),
    rateLimitEnv(db, authLimiter, learnerLimiter),
    async () => ({ uid: "synthetic-alice" }),
  );
  assert.equal(response.status, 503);
  assert.equal(learnerLimiter.calls[0].key, "learner:synthetic-alice");
  assert.equal(db.calls.length, 0);
});

test("missing HMAC secret fails closed before Firebase authentication", async () => {
  const db = fakeDb();
  const authLimiter = fakeRateLimiter(true);
  const learnerLimiter = fakeRateLimiter(true);
  let authenticated = false;
  const response = await handleRequest(
    testRequest("https://api.example.test/api/me", {
      headers: { "CF-Connecting-IP": "203.0.113.10", Authorization: "Bearer test" },
    }),
    { DB: db, FIREBASE_PROJECT_ID: PROJECT, AUTH_IP_LIMITER: authLimiter, LEARNER_UID_LIMITER: learnerLimiter },
    async () => { authenticated = true; return { uid: "synthetic-alice" }; },
  );
  assert.equal(response.status, 503);
  assert.equal(authenticated, false);
  assert.equal(authLimiter.calls.length, 0);
  assert.equal(db.calls.length, 0);
});

test("missing client IP fails closed instead of sharing one anonymous quota", async () => {
  const db = fakeDb();
  const authLimiter = fakeRateLimiter(true);
  const learnerLimiter = fakeRateLimiter(true);
  const response = await handleRequest(
    new Request("https://api.example.test/api/me", {
      headers: { Authorization: "Bearer test" },
    }),
    rateLimitEnv(db, authLimiter, learnerLimiter),
    async () => ({ uid: "synthetic-alice" }),
  );
  assert.equal(response.status, 503);
  assert.equal(authLimiter.calls.length, 0);
  assert.equal(db.calls.length, 0);
});
