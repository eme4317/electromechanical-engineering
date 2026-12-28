# EME AI Tutor Durable Object limiter

This Worker provides the Durable Object class used by the Pages AI Tutor Function. It enforces a fixed-window limit of 5 accepted requests per visitor IP pseudonym per 60 seconds and a shared ceiling of 100 model-inference reservations per UTC calendar month. The global budget uses the fixed Durable Object name `eme-ai-tutor-global-monthly-budget-v1`; visitor objects use HMAC-SHA-256 pseudonyms. The raw IP is never stored.

The Worker class is SQLite-backed. Request-path counter updates use the synchronous `ctx.storage.kv` API so each read/validate/update sequence completes atomically without holding a global event lock across asynchronous storage operations. Invalid or future-dated stored state fails closed and is not silently reset.

## Cloudflare Worker Previews

The main `wrangler.jsonc` also defines a `previews.durable_objects.bindings` entry for `VISITOR_LIMITER`. This is required by the Workers Builds Preview command (`npx wrangler preview`). Because the binding refers to the class defined in this same Worker and does not set `script_name`, Cloudflare provisions a separate Durable Object namespace and storage for each Worker Preview. The Preview does not reuse the Production namespace. Keep the class and SQLite migration at the top level, and keep the Preview binding in the `previews` block.

This branch-scoped Worker Preview is distinct from the dedicated `eme-ai-tutor-limiter-preview` Worker below. The dedicated Worker is intended for the Pages project's Preview environment binding; the `previews` block above is for Cloudflare Workers Builds branch previews. Neither path should bind to the Production namespace.

## Separate Production and Preview Workers

**Never bind Pages Preview to the Production Durable Object namespace.** A Pages Preview environment must use a separately deployed Worker and therefore a separate Durable Object namespace.

| Environment | Wrangler config | Worker name | Pages binding |
|---|---|---|---|
| Production | `wrangler.jsonc` | `eme-ai-tutor-limiter` | `AI_TUTOR_LIMITER` → `VisitorRateLimiter` from the Production Worker |
| Preview | `wrangler.preview.jsonc` | `eme-ai-tutor-limiter-preview` | `AI_TUTOR_LIMITER` → `VisitorRateLimiter` from the Preview Worker |

The two Wrangler configurations declare independent SQLite-backed Durable Object classes. Do not replace the Preview binding with the Production Worker, even temporarily. A Worker Preview deployment is not a substitute for the dedicated Pages Preview Worker binding.

## Deploy commands — do not run as part of routine Preview setup

From this directory, with Wrangler authenticated to the EME Cloudflare account:

Preview Worker only:

```sh
npx wrangler deploy --config wrangler.preview.jsonc
```

Production Worker — separate release only, requiring explicit Production authorization:

```sh
npx wrangler deploy --config wrangler.jsonc
```

Do not deploy the Production configuration while preparing or testing Preview. The Preview Worker must be deployed and its distinct namespace ID verified before the Pages Preview binding is configured.

## Bind each Pages environment separately

In Cloudflare Dashboard → Workers & Pages → Pages → `electromechanical-engineering` → Settings → Bindings → Durable Object:

- **Production environment only:** variable name `AI_TUTOR_LIMITER`; select class `VisitorRateLimiter` from Worker `eme-ai-tutor-limiter`.
- **Preview environment only:** variable name `AI_TUTOR_LIMITER`; select class `VisitorRateLimiter` from Worker `eme-ai-tutor-limiter-preview`.

After configuration, independently verify the namespace IDs. They must be different. Do not use a single shared binding for both environments.

The Pages Function derives the exact origin separately for each deployment: Production accepts only `https://electromechanical-engineering.pages.dev`; a Preview accepts only its Cloudflare-injected `CF_PAGES_URL`, validated as an HTTPS URL on this project's `*.electromechanical-engineering.pages.dev` host.

## Pages secrets and activation gates

The Pages Function—not the limiter Worker—uses `AI_TUTOR_IP_HASH_SECRET`. Configure it as a Pages secret in each environment, using separate randomly generated values for Preview and Production so visitor pseudonyms cannot be correlated across environments. Keep secret values out of Git, chat, screenshots, and source code.

Inference requires `AI_TUTOR_ENABLED=true` plus the appropriate environment-specific flag:

- Preview: `AI_TUTOR_PREVIEW_ENABLED=true`
- Production: `AI_TUTOR_PRODUCTION_ENABLED=true`

**Keep all three flags unset or false during setup and testing.** Do not enable inference as part of deploying the Preview Worker, creating bindings, or setting secrets. The API deliberately fails closed when required protections are missing. No AI inference test is authorized by this setup guide.

## Behavior, cost limits, and operational boundaries

- Fixed window: 5 accepted requests per 60 seconds per visitor IP pseudonym.
- AI Gateway currently has a separate fixed limit of 5 requests per 60 seconds, uniformly applied to all requests through that gateway. This is a shared gateway-wide throttle, not a per-visitor limit, and may throttle all learners collectively.
- A request-count limit is not a dollar spending cap. Verify an actual AI Gateway spend-limit policy and account-level Workers/Durable Objects spend safeguards before authorizing inference.
- Shared code-level inference reservation ceiling: 100 per UTC month.
- NAT/shared networks share a visitor quota; mobile carrier IP changes can affect continuity.
- The monthly ceiling is not a guaranteed spending cap or an account billing lock. Provider failures still consume a reservation by design.
- Limiter Durable Object requests and storage can themselves incur usage. Free-tier allowances are finite; do not upgrade or enable paid billing. Verify account usage and no-charge behavior before any inference authorization.
- The monthly ceiling does not cap static Pages requests, Durable Object requests used to check the ceiling, or other Cloudflare products.
- Structurally invalid requests are rejected before quota consumption. Valid requests reserve visitor and monthly quota before inference; rejected requests do not reach Workers AI.
- No raw IP, prompt, or conversation content is stored in the Durable Object.
