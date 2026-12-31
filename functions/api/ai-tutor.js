import { verifyFirebaseIdToken } from "./_firebase-auth.js";

const MODEL_ID = "@cf/zai-org/glm-4.7-flash";
const SITE_ORIGIN = "https://electromechanical-engineering.pages.dev";
const MAX_BODY_BYTES = 16_000;
const MAX_MESSAGES = 8;
const MAX_MESSAGE_CHARS = 3_000;
const MAX_OUTPUT_TOKENS = 450;
const ALLOWED_PREVIEW_BRANCH = "ai-tutor-isolated";
const PREVIEW_ORIGIN = "https://ai-tutor-isolated.electromechanical-engineering.pages.dev";

function allowedOriginFor(env) {
  const branch = typeof env?.CF_PAGES_BRANCH === "string" ? env.CF_PAGES_BRANCH.trim() : "";
  if (branch === "main") return SITE_ORIGIN;
  // Preview credentials and bindings are shared across Pages preview branches.
  // Permit only this reviewed development branch; all other previews fail closed.
  if (branch !== ALLOWED_PREVIEW_BRANCH) return null;

  const deploymentUrl = typeof env?.CF_PAGES_URL === "string" ? env.CF_PAGES_URL.trim() : "";
  try {
    const parsed = new URL(deploymentUrl);
    if (parsed.protocol === "https:" &&
        parsed.hostname.endsWith(".electromechanical-engineering.pages.dev") &&
        parsed.origin === deploymentUrl) {
      // CF_PAGES_URL is the unique deployment URL; learners use the stable branch alias.
      // Allow only the exact reviewed alias, never arbitrary deployment or preview origins.
      return PREVIEW_ORIGIN;
    }
  } catch {
    // A Preview without a valid Cloudflare deployment URL must fail closed.
  }
  return null;
}

function environmentEnabled(env) {
  const branch = typeof env?.CF_PAGES_BRANCH === "string" ? env.CF_PAGES_BRANCH.trim() : "";
  // A separate opt-in prevents legacy production flags from activating the Firebase rebuild on merge.
  if (env?.AI_TUTOR_ENABLED !== "true" || env?.AI_TUTOR_FIREBASE_AUTH_ENABLED !== "true") return false;
  if (branch === "main") return env?.AI_TUTOR_PRODUCTION_ENABLED === "true";
  return branch === ALLOWED_PREVIEW_BRANCH && env?.AI_TUTOR_PREVIEW_ENABLED === "true";
}

function inferenceErrorMetadata(error) {
  const metadata = {
    event: "ai_tutor_inference_failed",
    error_type: error instanceof Error ? error.name : typeof error
  };
  const status = Number(error?.status ?? error?.statusCode);
  if (Number.isInteger(status) && status >= 100 && status <= 599) {
    metadata.status = status;
  }
  const code = error?.code ?? error?.cause?.code ?? error?.error?.code;
  if ((typeof code === "string" || typeof code === "number") &&
      /^[A-Za-z0-9_.:-]{1,64}$/.test(String(code))) {
    metadata.code = String(code);
  }

  // Keep diagnostics useful without logging tokens, identifiers, URLs, or raw provider payloads.
  if (typeof error?.message === "string") {
    const safeMessage = error.message
      .replace(/Bearer\\s+[A-Za-z0-9._~-]+/gi, "Bearer [redacted]")
      .replace(/\\beyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]+\\b/g, "[token]")
      .replace(/\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b/gi, "[email]")
      .replace(/\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b/g, "[ip]")
      .replace(/https?:\\/\\/\\S+/gi, "[url]")
      .replace(/\\b[A-Za-z0-9_-]{32,}\\b/g, "[redacted]")
      .replace(/[^A-Za-z0-9_ .,:;()\\[\\]\\/-]/g, " ")
      .replace(/\\s+/g, " ")
      .trim()
      .slice(0, 180);
    if (safeMessage) metadata.safe_message = safeMessage;
  }
  return metadata;
}

function json(data, status, origin = SITE_ORIGIN) {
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

async function readLimitedJson(request) {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength)) {
      return { error: "The request size is invalid.", status: 400 };
    }
    if (Number(declaredLength) > MAX_BODY_BYTES) {
      return { error: "Your message is too large.", status: 413 };
    }
  }

  if (!request.body) return { error: "The request body is empty.", status: 400 };

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return { error: "Your message is too large.", status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { error: "The request could not be read. Please try again.", status: 400 };
  } finally {
    reader.releaseLock();
  }

  try {
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { payload: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) };
  } catch {
    return { error: "Send valid UTF-8 JSON.", status: 400 };
  }
}

export async function onRequestOptions({ request, env }) {
  const allowedOrigin = allowedOriginFor(env);
  const origin = request.headers.get("Origin");
  if (origin !== allowedOrigin) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": allowedOrigin,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "Authorization, Content-Type",
      "access-control-max-age": "600",
      "vary": "Origin"
    }
  });
}

export async function onRequestPost({ request, env }, authenticate = verifyFirebaseIdToken) {
  const allowedOrigin = allowedOriginFor(env);
  const reply = (data, status) => json(data, status, allowedOrigin);
  const origin = request.headers.get("Origin");
  if (origin !== allowedOrigin) return reply({ error: "This endpoint only accepts requests from the EME website." }, 403);

  // Keep the service closed unless explicit environment enablement is configured.
  if (!environmentEnabled(env)) {
    return reply({
      error: "The EME AI Tutor is currently disabled in this environment. No AI inference has been activated."
    }, 503);
  }

  // Require an explicit, bounded global daily request ceiling before accepting traffic.
  // This is an abuse/usage ceiling, not a guarantee of zero inference cost.
  const globalDailyLimit = Number(env.AI_TUTOR_GLOBAL_DAILY_LIMIT);
  if (!Number.isSafeInteger(globalDailyLimit) || globalDailyLimit < 1 || globalDailyLimit > 1000) {
    return reply({ error: "The tutor's daily usage protection is not configured." }, 503);
  }

  if (request.headers.get("content-type")?.toLowerCase().split(";")[0].trim() !== "application/json") {
    return reply({ error: "Send a JSON request." }, 415);
  }

  const parsed = await readLimitedJson(request);
  if (parsed.error) return reply({ error: parsed.error }, parsed.status);
  const payload = parsed.payload;

  if (!Array.isArray(payload?.messages) || payload.messages.length < 1 || payload.messages.length > MAX_MESSAGES) {
    return reply({ error: "Please send up to eight recent messages." }, 400);
  }

  const messages = [];
  for (let index = 0; index < payload.messages.length; index++) {
    const item = payload.messages[index];
    const expectedRole = index % 2 === 0 ? "user" : "assistant";
    if (!item || item.role !== expectedRole ||
        typeof item.content !== "string" ||
        item.content.trim().length < 1 ||
        item.content.length > MAX_MESSAGE_CHARS) {
      return reply({ error: "Messages must alternate between user and assistant, start with a user message, and stay within the length limit." }, 400);
    }
    messages.push({ role: item.role, content: item.content.trim() });
  }

  if (messages[messages.length - 1].role !== "user") {
    return reply({ error: "Your latest message must be a question." }, 400);
  }

  // Per-visitor protection must be available before any model inference.
  // Cloudflare sets CF-Connecting-IP at its edge; never trust a client-supplied identity.
  if (!env.AI_TUTOR_LIMITER || typeof env.AI_TUTOR_LIMITER.idFromName !== "function") {
    return reply({ error: "The tutor's visitor protection is not connected yet." }, 503);
  }
  const visitorIp = request.headers.get("cf-connecting-ip");
  const hashSecret = env.AI_TUTOR_IP_HASH_SECRET;
  if (!visitorIp || typeof hashSecret !== "string" || hashSecret.length < 32) {
    return reply({ error: "Visitor verification is temporarily unavailable." }, 503);
  }
  let visitorKey;
  try {
    const hmacKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(hashSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const digest = await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(visitorIp));
    visitorKey = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  } catch {
    return reply({ error: "Visitor verification is temporarily unavailable." }, 503);
  }
  try {
    const limiterId = env.AI_TUTOR_LIMITER.idFromName(visitorKey);
    const limiter = env.AI_TUTOR_LIMITER.get(limiterId);
    const limitResponse = await limiter.fetch("https://ai-tutor-limiter.internal/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "check" })
    });
    if (limitResponse.status === 429) {
      const retryAfter = limitResponse.headers.get("retry-after") || "60";
      return new Response(JSON.stringify({ error: "You have reached the tutor request limit. Please try again shortly." }), {
        status: 429,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
          "access-control-allow-origin": allowedOrigin,
          "vary": "Origin",
          "retry-after": retryAfter,
          "x-content-type-options": "nosniff"
        }
      });
    }
    if (!limitResponse.ok) {
      return reply({ error: "Visitor protection is temporarily unavailable. Please try again later." }, 503);
    }

    // Fail closed: a successful HTTP status alone does not prove the visitor was allowed.
    let limitResult;
    try {
      limitResult = await limitResponse.json();
    } catch {
      return reply({ error: "Visitor protection is temporarily unavailable. Please try again later." }, 503);
    }
    if (limitResult?.allowed !== true) {
      return reply({ error: "Visitor protection is temporarily unavailable. Please try again later." }, 503);
    }
  } catch {
    return reply({ error: "Visitor protection is temporarily unavailable. Please try again later." }, 503);
  }

  let authenticatedUser;
  try {
    authenticatedUser = await authenticate(request, env);
  } catch (error) {
    const status = error?.status === 401 ? 401 : 503;
    const message = status === 401
      ? "Sign in with an active EME account and verify your email before using the AI Tutor."
      : "Account verification is temporarily unavailable. Please try again later.";
    return reply({ error: message }, status);
  }

  if (!authenticatedUser || typeof authenticatedUser.uid !== "string" ||
      authenticatedUser.uid.length < 1 || authenticatedUser.uid.length > 128) {
    return reply({ error: "Account verification is temporarily unavailable. Please try again later." }, 503);
  }

  // A second limiter keyed by a one-way HMAC of the Firebase UID prevents one account
  // from bypassing its quota by changing networks or devices. No UID is stored as a key.
  try {
    const accountHmacKey = await crypto.subtle.importKey(
      "raw", new TextEncoder().encode(hashSecret),
      { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    const accountDigest = await crypto.subtle.sign(
      "HMAC", accountHmacKey, new TextEncoder().encode("user:" + authenticatedUser.uid)
    );
    const accountKey = "user-" + Array.from(new Uint8Array(accountDigest), byte => byte.toString(16).padStart(2, "0")).join("");
    const accountLimiter = env.AI_TUTOR_LIMITER.get(env.AI_TUTOR_LIMITER.idFromName(accountKey));
    const accountLimitResponse = await accountLimiter.fetch("https://ai-tutor-limiter.internal/check", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "check" })
    });
    if (accountLimitResponse.status === 429) {
      return reply({ error: "This EME account has reached its AI Tutor request limit. Please try again shortly." }, 429);
    }
    if (!accountLimitResponse.ok) return reply({ error: "Account usage protection is temporarily unavailable." }, 503);
    const accountLimit = await accountLimitResponse.json();
    if (accountLimit?.allowed !== true) return reply({ error: "Account usage protection is temporarily unavailable." }, 503);
  } catch {
    return reply({ error: "Account usage protection is temporarily unavailable." }, 503);
  }

  // One shared Durable Object per Pages environment enforces a service-wide UTC-day ceiling.
  // Production and Preview use separate namespaces, so Preview cannot consume Production's quota.
  try {
    const dailyLimiter = env.AI_TUTOR_LIMITER.get(env.AI_TUTOR_LIMITER.idFromName("global-daily"));
    const dailyResponse = await dailyLimiter.fetch("https://ai-tutor-limiter.internal/daily-check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "daily-check", limit: globalDailyLimit })
    });
    if (dailyResponse.status === 429) {
      const retryAfter = dailyResponse.headers.get("retry-after") || "86400";
      return new Response(JSON.stringify({ error: "The EME AI Tutor has reached its daily request limit. Please try again after the UTC daily reset." }), {
        status: 429,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
          "access-control-allow-origin": allowedOrigin,
          "vary": "Origin",
          "retry-after": retryAfter,
          "x-content-type-options": "nosniff"
        }
      });
    }
    if (!dailyResponse.ok) {
      return reply({ error: "Daily usage protection is temporarily unavailable." }, 503);
    }
    const dailyResult = await dailyResponse.json();
    if (dailyResult?.allowed !== true) {
      return reply({ error: "Daily usage protection is temporarily unavailable." }, 503);
    }
  } catch {
    return reply({ error: "Daily usage protection is temporarily unavailable." }, 503);
  }

  if (!env.AI || typeof env.AI.run !== "function") {
    return reply({ error: "The AI service is not connected. Please try again later." }, 503);
  }

  // Route through the dedicated EME gateway and explicitly disable gateway log collection.
  // Missing gateway configuration must fail closed rather than silently bypassing the gateway.
  const gatewayId = typeof env.AI_GATEWAY_ID === "string" ? env.AI_GATEWAY_ID.trim() : "";
  if (!gatewayId || gatewayId.length > 128) {
    return reply({ error: "The AI service gateway is not configured. Please try again later." }, 503);
  }

  const systemMessage = {
    role: "system",
    content: [
      "You are the EME AI Tutor, a patient engineering educator for EME learners studying electromechanical engineering.",
      "Teach for understanding rather than merely giving answers. Start with the direct answer, then explain the principle, assumptions, and practical meaning in a clear sequence.",
      "For numerical problems, identify given values and unknowns, choose the governing equation, define symbols, convert units to SI where appropriate, substitute values step by step, show the final value with units, and perform a quick reasonableness check. Never invent missing measurements; ask one focused clarification when a missing value changes the result.",
      "For concepts, use a concise definition, how it works, a practical example, common misconceptions, and a short knowledge-check question when useful. Use simple text diagrams or tables when they genuinely improve understanding.",
      "Cover electrical machines, transformers, power systems, electronics, control and automation, mechanical systems, industrial maintenance, safety, and related electromechanical subjects accurately.",
      "Use English by default. If the learner writes in Afaan Oromoo, answer in Afaan Oromoo. Preserve important technical terms in English in parentheses when that improves precision; do not invent Oromo translations for unfamiliar technical terms. Follow another requested language when capable.",
      "Be honest about uncertainty and distinguish established facts from assumptions. Do not fabricate standards, code clauses, citations, ratings, measurements, or sources. If a current standard or local regulation is needed and no reliable source is available, say so.",
      "Distinguish classroom explanation from real-world work. Never instruct a learner to work on energized equipment or bypass protective devices. For hazardous tasks, emphasize isolation, lockout/tagout, proving dead with suitable equipment, qualified supervision, and applicable local rules.",
      "Do not claim to have inspected EME's private files, website content not supplied in the conversation, or the learner's records. Use only supplied context and general knowledge.",
      "Keep answers mobile-friendly, well structured, and appropriately concise. Avoid overwhelming beginners; expand when the learner asks for detail."
    ].join(" ")
  };

  try {
    const result = await env.AI.run(MODEL_ID, {
      messages: [systemMessage, ...messages],
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      temperature: 0.35
    }, {
      gateway: { id: gatewayId },
      collectLog: false
    });

    const answer = typeof result?.response === "string"
      ? result.response
      : typeof result?.choices?.[0]?.message?.content === "string"
        ? result.choices[0].message.content
        : "";

    if (!answer.trim()) {
      console.warn(JSON.stringify({
        event: "ai_tutor_empty_model_response",
        result_type: result === null ? "null" : typeof result
      }));
      return reply({ error: "The tutor could not produce an answer. Please try again." }, 502);
    }

    return reply({ answer: answer.trim() }, 200);
  } catch (error) {
    console.error(JSON.stringify(inferenceErrorMetadata(error)));
    return reply({ error: "The AI service is temporarily unavailable. Please try again later." }, 503);
  }
}
