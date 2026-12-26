const ALLOWED_BRANCH = "feature/eme-ai-tutor";

export async function onRequestGet({ env }) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (env.CF_PAGES_BRANCH !== ALLOWED_BRANCH) {
    return new Response(JSON.stringify({ error: "Not available." }), { status: 404, headers });
  }
  if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY) {
    return new Response(JSON.stringify({ error: "Security verification is not configured." }), { status: 503, headers });
  }
  return new Response(JSON.stringify({ siteKey: env.TURNSTILE_SITE_KEY }), { status: 200, headers });
}
