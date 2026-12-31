# EME AI Tutor visitor limiter

A private Durable Object namespace for the Pages Function. It enforces a fixed-window limit of 5 accepted requests per visitor IP pseudonym per 60 seconds, plus a shared per-environment UTC-day request ceiling through a reserved `global-daily` Durable Object name. The raw IP is never stored. Pages uses HMAC-SHA-256 with the secret `AI_TUTOR_IP_HASH_SECRET` to derive the Durable Object name, preventing straightforward guessing of visitor IPs from an unkeyed hash.

## Deploy

**Deployment verification (read-only):** The currently inspected Preview and Production Worker scripts both contain the visitor `check` action and the shared UTC-day `daily-check` action used by the latest Pages Function. Their Pages bindings point to separate Preview and Production Durable Object namespaces. This confirms deployed code and environment separation; it does not prove live storage, quota, concurrency, or alarm behavior. Keep AI Tutor inference disabled until those runtime behaviors and the remaining release checks are verified. Unit tests against the branch do not deploy this Worker.

Deploy the Worker before enabling either Pages environment, then verify the deployed Worker version and confirm its Durable Object namespace is the same namespace bound to that Pages environment. Production and Preview must continue to use their separate namespaces. Do not run `wrangler deploy` against Production without explicit release approval.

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

Pages has the `AI_TUTOR_IP_HASH_SECRET` secret and the `AI_TUTOR_LIMITER` Durable Object binding configured for both environments; never expose or commit the secret value. The approved `AI_TUTOR_GLOBAL_DAILY_LIMIT` is `25` in both Preview and Production. Keep `AI_TUTOR_ENABLED`, `AI_TUTOR_PREVIEW_ENABLED`, and `AI_TUTOR_PRODUCTION_ENABLED` under separate release approval; do not enable inference as part of routine configuration. The API deliberately fails closed if the binding, secret, or valid daily ceiling is missing. The daily counter is shared by all authenticated users in that environment and resets at 00:00 UTC. Production and Preview use separate Durable Object namespaces and therefore have separate daily counters. Rotating this secret changes visitor identifiers and resets their rate-limit identity.

## Runtime tests

The Durable Object runtime suite uses Cloudflare's Workers Vitest integration and isolated local storage; it does not contact or consume quota in the deployed Preview or Production namespaces. From this directory, run:

```sh
npm install --no-audit --no-fund
npm run test:runtime
```

The suite verifies persisted visitor and daily counters, concurrent requests, corrupt-state fail-closed behavior, and alarm cleanup in the Cloudflare Workers runtime. Keep the existing Node unit tests as a separate API and limiter logic check.

## Behavior and limitations

- Fixed window: 5 accepted requests per 60 seconds, per Cloudflare visitor IP.
- NAT/shared networks share a quota; mobile carrier IP changes can affect continuity.
- The global daily counter is a strict request-count ceiling, not a dollar or Neuron spending cap. Per-request model usage varies, and Cloudflare account billing-plan behavior must be verified separately before inference is enabled.
- Durable Object storage and requests have free allowances but can exceed free quotas; do not enable billing or upgrade. Keep the AI Tutor disabled unless the account's no-charge behavior is verified.
- Structurally invalid requests are rejected before they consume quota. Valid requests are counted by the Durable Object before inference; rate-limited requests never reach Workers AI.
- No raw IP, prompt, or conversation content is stored in the Durable Object. The HMAC secret is held as a Pages secret, not in source control.
