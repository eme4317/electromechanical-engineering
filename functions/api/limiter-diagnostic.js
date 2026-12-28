const PROBE_ID = "eme-ai-tutor-preview-concurrency-probe-v1";
const PROBE_REQUESTS = 6;

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store, max-age=0",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff"
    }
  });
}

async function equalSecret(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string" ||
      provided.length < 32 || provided.length > 128 || expected.length < 32) {
    return false;
  }
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected))
  ]);
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

export async function onRequestGet({ request, env }) {
  // This diagnostic is available only on the approved Step 4 Preview while
  // both inference switches are explicitly off. It is never a model endpoint.
  if (
    env.CF_PAGES_BRANCH !== "feature/step-4-learning-progress" ||
    env.AI_TUTOR_ENABLED !== "false" ||
    env.AI_TUTOR_PREVIEW_ENABLED !== "false"
  ) {
    return new Response(null, { status: 404 });
  }

  const supplied = new URL(request.url).searchParams.get("token");
  if (!await equalSecret(supplied, env.AI_TUTOR_LIMITER_PROBE_SECRET)) {
    return new Response(null, { status: 404 });
  }

  if (!env.AI_TUTOR_LIMITER ||
      typeof env.AI_TUTOR_LIMITER.idFromName !== "function" ||
      typeof env.AI_TUTOR_LIMITER.get !== "function") {
    return json({ passed: false, error: "Preview Durable Object binding is unavailable." }, 503);
  }

  try {
    const id = env.AI_TUTOR_LIMITER.idFromName(PROBE_ID);
    const stub = env.AI_TUTOR_LIMITER.get(id);
    const responses = await Promise.all(Array.from({ length: PROBE_REQUESTS }, () =>
      stub.fetch("https://ai-tutor-limiter.internal/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "check" })
      })
    ));

    const results = await Promise.all(responses.map(async response => {
      let body;
      try {
        body = await response.json();
      } catch {
        body = { error: "Invalid limiter response." };
      }
      return { status: response.status, allowed: body?.allowed === true };
    }));

    const allowed = results.filter(result => result.status === 200 && result.allowed).length;
    const rateLimited = results.filter(result => result.status === 429).length;
    const passed = allowed === 5 && rateLimited === 1 &&
      results.every(result => result.status === 200 || result.status === 429);

    return json({
      passed,
      test: "deployed-preview-durable-object-concurrency",
      requests_sent_concurrently: PROBE_REQUESTS,
      allowed: allowed,
      rate_limited: rateLimited,
      expected: { allowed: 5, rate_limited: 1 },
      inference_enabled: false,
      inference_calls: 0,
      monthly_budget_touched: false,
      note: "Uses a dedicated Preview-only test object; does not call the AI model or the global monthly budget."
    }, passed ? 200 : 500);
  } catch {
    return json({ passed: false, error: "Deployed limiter concurrency probe failed closed." }, 503);
  }
}
