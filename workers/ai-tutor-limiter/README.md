# EME AI Tutor visitor limiter

A private Durable Object namespace for the Pages Function. It enforces a fixed-window limit of 5 accepted requests per visitor IP pseudonym per 60 seconds. The raw IP is never stored. Pages uses HMAC-SHA-256 with the secret `AI_TUTOR_IP_HASH_SECRET` to derive the Durable Object name, preventing straightforward guessing of visitor IPs from an unkeyed hash.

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

The Pages Function derives the exact origin separately for each deployment: Production accepts only `https://electromechanical-engineering.pages.dev`; a Preview accepts only its Cloudflare-injected `CF_PAGES_URL` (validated as an HTTPS URL on this project's `*.electromechanical-engineering.pages.dev` host). No shared origin variable is needed. Inference also has two explicit gates: the global `AI_TUTOR_ENABLED=true` switch plus `AI_TUTOR_PREVIEW_ENABLED=true` for Preview, or `AI_TUTOR_PRODUCTION_ENABLED=true` for Production. Keep both environment-specific flags unset until each release is separately approved.

Add a Pages secret named `AI_TUTOR_IP_HASH_SECRET` containing at least 32 bytes of randomly generated secret material. Generate it with a trusted password manager; never commit it to Git or paste it into source code. Configure it for the same environments as the binding. Redeploy Pages after adding the binding and secret. Do not set `AI_TUTOR_ENABLED=true`, `AI_TUTOR_PREVIEW_ENABLED=true`, or `AI_TUTOR_PRODUCTION_ENABLED=true` as part of this setup. The API deliberately fails closed if the binding or secret is missing. Rotating this secret changes visitor identifiers and resets their rate-limit identity.

## Behavior and limitations

- Fixed window: 5 accepted requests per 60 seconds, per Cloudflare visitor IP.
- NAT/shared networks share a quota; mobile carrier IP changes can affect continuity.
- This is abuse friction, not user authentication or a guaranteed global spending cap.
- Durable Object storage and requests have free allowances but can exceed free quotas; do not enable billing or upgrade. Keep the AI Tutor disabled unless the account's no-charge behavior is verified.
- Structurally invalid requests are rejected before they consume quota. Valid requests are counted by the Durable Object before inference; rate-limited requests never reach Workers AI.
- No raw IP, prompt, or conversation content is stored in the Durable Object. The HMAC secret is held as a Pages secret, not in source control.
