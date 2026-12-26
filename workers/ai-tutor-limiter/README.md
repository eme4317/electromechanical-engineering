# EME AI Tutor visitor limiter

A private Durable Object namespace for the Pages Function. It enforces a fixed-window limit of 5 accepted requests per visitor IP hash per 60 seconds. The raw IP is never stored; Pages hashes Cloudflare's edge-provided `CF-Connecting-IP` with SHA-256 and uses that digest as the Durable Object name.

## Deploy

From this directory, with Wrangler authenticated to the EME Cloudflare account:

```sh
npx wrangler deploy
```

The Worker has `workers_dev = false`; it does not expose a public workers.dev URL. Its Durable Object namespace is then available to bind to the Pages project.

## Bind to Pages

In Cloudflare Dashboard → Workers & Pages → Pages → `electromechanical-engineering` → Settings → Bindings → Add → Durable Object:

- Variable name: `AI_TUTOR_LIMITER`
- Durable Object namespace: `VisitorRateLimiter` from Worker `eme-ai-tutor-limiter`
- Configure it for Production (and Preview if desired).

Redeploy Pages after adding the binding. Do not set `AI_TUTOR_ENABLED=true` as part of this setup. The API deliberately fails closed if this binding is missing.

## Behavior and limitations

- Fixed window: 5 accepted requests per 60 seconds, per Cloudflare visitor IP.
- NAT/shared networks share a quota; mobile carrier IP changes can affect continuity.
- This is abuse friction, not user authentication or a guaranteed global spending cap.
- Durable Object storage and requests have free allowances but can exceed free quotas; do not enable billing or upgrade. Keep the AI Tutor disabled unless the account's no-charge behavior is verified.
- Requests are counted before inference. Rejected requests never reach Workers AI.
- No raw IP, prompt, or conversation content is stored in the Durable Object.
