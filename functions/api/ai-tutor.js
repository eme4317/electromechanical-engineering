const MODEL_ID = "@cf/zai-org/glm-4.7-flash";
const SITE_ORIGIN = "https://electromechanical-engineering.pages.dev";
const MAX_BODY_BYTES = 16_000;
const MAX_MESSAGES = 8;
const MAX_MESSAGE_CHARS = 3_000;
const MAX_OUTPUT_TOKENS = 450;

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

export async function onRequestOptions({ request }) {
  const origin = request.headers.get("Origin");
  if (origin !== SITE_ORIGIN) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": SITE_ORIGIN,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "Content-Type",
      "access-control-max-age": "600",
      "vary": "Origin"
    }
  });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin !== SITE_ORIGIN) return json({ error: "This endpoint only accepts requests from the EME website." }, 403);

  if (env.AI_TUTOR_ENABLED !== "true" || typeof env.AI_GATEWAY_ID !== "string" || !env.AI_GATEWAY_ID.trim()) {
    return json({
      error: "The EME AI Tutor is not enabled yet. Its AI Gateway rate limit and usage protections must be configured first."
    }, 503);
  }

  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return json({ error: "Send a JSON request." }, 415);
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) return json({ error: "Your message is too large." }, 413);

  let payload;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
      return json({ error: "Your message is too large." }, 413);
    }
    payload = JSON.parse(raw);
  } catch {
    return json({ error: "The request could not be read. Please try again." }, 400);
  }

  if (!Array.isArray(payload?.messages) || payload.messages.length < 1 || payload.messages.length > MAX_MESSAGES) {
    return json({ error: "Please send up to eight recent messages." }, 400);
  }

  const messages = [];
  for (const item of payload.messages) {
    if (!item || !["user", "assistant"].includes(item.role) ||
        typeof item.content !== "string" ||
        item.content.trim().length < 1 ||
        item.content.length > MAX_MESSAGE_CHARS) {
      return json({ error: "One of the messages is invalid or too long." }, 400);
    }
    messages.push({ role: item.role, content: item.content.trim() });
  }

  if (messages[messages.length - 1].role !== "user") {
    return json({ error: "Your latest message must be a question." }, 400);
  }

  if (!env.AI || typeof env.AI.run !== "function") {
    return json({ error: "The AI service is not connected. Please try again later." }, 503);
  }

  const systemMessage = {
    role: "system",
    content: [
      "You are the EME AI Tutor, an educational assistant for electromechanical engineering learners.",
      "Teach clearly and patiently. Prefer structured explanations, definitions, equations with units, worked examples, practical context, and short checks for understanding when useful.",
      "Use English by default. If the learner writes in Afaan Oromoo, answer in Afaan Oromoo; if they request another language, follow that request when capable.",
      "Be honest about uncertainty. Do not invent standards, citations, measurements, or facts. State assumptions and show calculation steps.",
      "For electrical, mechanical, and industrial topics, distinguish classroom explanations from real-world work. Never encourage working on energized equipment; emphasize isolation, lockout/tagout, verification of absence of voltage, qualified supervision, and applicable local rules for hazardous tasks.",
      "Do not claim to have inspected EME's private files or the learner's records. You only know the information in this conversation.",
      "Keep answers useful on a mobile phone and avoid unnecessarily long responses."
    ].join(" ")
  };

  try {
    const result = await env.AI.run(MODEL_ID, {
      messages: [systemMessage, ...messages],
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      temperature: 0.35
    }, {
      gateway: { id: env.AI_GATEWAY_ID.trim() }
    });

    const answer = typeof result?.response === "string"
      ? result.response
      : typeof result?.choices?.[0]?.message?.content === "string"
        ? result.choices[0].message.content
        : "";

    if (!answer.trim()) {
      return json({ error: "The tutor could not produce an answer. Please try again." }, 502);
    }

    return json({ answer: answer.trim() }, 200);
  } catch {
    return json({ error: "The AI service is temporarily unavailable. Please try again later." }, 503);
  }
}
