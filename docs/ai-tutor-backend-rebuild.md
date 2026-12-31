# EME AI Tutor secure backend rebuild

**Status:** isolated development branch only. This document does not authorize a preview deployment, production setting change, merge, or production release.

## Scope and preservation

- Keep the live production website and lesson content unchanged. The isolated development branch includes the Firebase sign-in UI on the AI Tutor page; it is not live on Production.
- Keep the existing Cloudflare Pages Function endpoint and request/response shape.
- Preserve the existing HMAC-based visitor limiter and its fail-closed behavior.
- Require Firebase Authentication for every AI Tutor request.
- Do not persist questions, answers, profiles, or learner progress in this API.
- Use only synthetic test identities during development and validation.

## Authentication contract

The browser must send the Firebase ID token in the HTTP `Authorization: Bearer <ID_TOKEN>` header. The server:

1. Uses the existing EME Firebase Web app's public project ID and Web API key by default; optional `FIREBASE_PROJECT_ID` and `FIREBASE_WEB_API_KEY` environment variables can override them.
2. Validates JWT structure, RS256 algorithm, key ID, signature, issuer, audience, subject, issue time, expiry, authentication time, and `email_verified === true`.
3. Retrieves Firebase's published Secure Token JWK set and caches it in memory according to the published cache lifetime.
4. Calls Firebase Identity Toolkit `accounts:lookup` to confirm the account still exists, its email remains verified, it is not disabled, and the token's authentication time is not older than Firebase's `validSince` value.
5. Fails closed if either signature-key retrieval or account-status verification is unavailable.

No Firebase service-account JSON, private key, Admin SDK credential, or learner password belongs in this repository. The Firebase Web API key is public client configuration, not a private credential. The existing EME Firebase Web app configuration is already present in the browser client; the backend uses the same public values as defaults so no Cloudflare setting change is required. Optional environment overrides are supported.

## Request protection

- Validate the origin, content type, bounded request body, and message schema.
- Consume the existing visitor/IP quota before external authentication calls.
- Authenticate the Firebase user before any model inference.
- Apply a second quota using an HMAC-derived account identifier through the existing Durable Object namespace. The raw Firebase UID is not used as a Durable Object name.
- Apply a shared, environment-wide UTC-day request ceiling through a reserved Durable Object identity. Require `AI_TUTOR_GLOBAL_DAILY_LIMIT` to be explicitly configured as an integer from 1 to 1000; missing or invalid configuration fails closed.
- Fail closed if any quota check fails.
- Never accept a user ID supplied in the question payload.

The existing Durable Object allows five requests per visitor per 60-second window. The account-level check uses the same per-identity quota. A separate reserved Durable Object identity maintains one global daily request counter per Pages environment. Production and Preview use separate namespaces, so Preview does not consume Production's daily allowance. Shared IP addresses may share the visitor quota; account quotas apply across a user's devices. The daily counter increments after visitor and account authorization but before the model call. It therefore counts accepted inference attempts, including attempts that later fail at the model provider. It limits request volume only; it is not a spending cap or proof of zero cost.

## Inference

Use the existing Pages Workers AI binding directly:

- Model: `@cf/zai-org/glm-4.7-flash`
- The current branch invokes `env.AI.run` through the Workers AI binding with the `eme-tutor` AI Gateway explicitly selected and `collectLog: false`. This is a Gateway-routed request, not a direct bypass. Prior read-only checks found the Gateway configured as BYOK-only with no provider configuration, and earlier model attempts returned HTTP 403 with zero tokens and zero recorded inference cost. Therefore this route is not proven operational and inference must remain disabled. The explicit `collectLog: false` option is intended to suppress prompt/response collection; this setting must be verified against current Cloudflare behavior before any real learner traffic. Gateway rate limits are shared at gateway level, not independently per learner.
- Keep the bounded output token setting and safe error handling.
- Preserve bilingual behavior: English by default, Afaan Oromoo when the learner writes in Afaan Oromoo.
- GLM-4.7-Flash is listed as available on Workers Free, with a 10,000-Neuron daily free allocation. The daily allowance is not unlimited. On a Free plan, requests beyond the allowance fail; on a Paid plan, usage beyond the allowance can be billed.
- Because the account's Workers plan could not be confirmed through the available read-only API permissions, do not enable real inference until the account is verified as Free or an explicit spending limit is agreed.
- Retain engineering safety guidance, uncertainty handling, calculation transparency, and mobile-friendly answers.

## Pages Function environment requirements

The existing Pages project must already provide its Workers AI binding, Durable Object limiter binding, and HMAC secret. In addition to the legacy enablement flags, this rebuild requires a new explicit `AI_TUTOR_FIREBASE_AUTH_ENABLED=true` opt-in. It must remain unset in Production until a separately approved release. The frontend has a separate source-level `FIREBASE_AUTH_RELEASE_ENABLED=false` switch, so production does not initialize Firebase or offer account creation. The sole approved preview alias is separately allowlisted for synthetic-account testing. Firebase project ID and Web API key default to the existing EME Firebase Web app's public configuration. Optional environment overrides are supported, but no Cloudflare setting change is required or made by this branch. The current backend still uses the existing `AI_GATEWAY_ID` (`eme-tutor`) in the third argument to `env.AI.run()`. Keep that setting while the gateway-routed path is under investigation; do not remove it or switch to a direct, non-gateway inference path without a separately reviewed change.

## Frontend integration status

The development branch now includes a Firebase modular Web SDK client integration for the existing EME Website Firebase app. It supports email/password sign-in, account creation, verification-email delivery, verification refresh, and sign-out. The AI Tutor sends a Firebase ID token in the Authorization bearer header only after the client reports a verified email. Recent conversation messages remain in page memory and are not persisted by this API.

The production `ai-tutor.html` remains unchanged and does not yet contain this integration. The exact `ai-tutor-isolated` branch alias is intentionally permitted to initialize Firebase for synthetic-account sign-in testing. This is a narrow preview-only exception; all other preview aliases remain disconnected. Public account creation is disabled on the preview alias to prevent untrusted visitors from creating Firebase accounts. Account creation is exposed only on the exact production origin after the separate production release switch is deliberately enabled. The preview shows the chat only after the browser reports a verified email and the server-side `/api/ai-tutor/auth-check` succeeds. This authentication check does not invoke the model. The endpoint accepts the production origin only when both `AI_TUTOR_ENABLED=true` and `AI_TUTOR_FIREBASE_AUTH_ENABLED=true`; this identity-only gate does not activate inference. Production frontend Firebase initialization remains separately disabled because `FIREBASE_AUTH_RELEASE_ENABLED=false`. The user has completed a synthetic-account sign-in, verified-email, server auth-check, and refresh-persistence test on the preceding isolated preview; the new clean branch must repeat automated browser and server checks before being considered validated.

## Required verification gates

- API contract, origin, malformed body, size, and content-type tests.
- Missing, invalid-signature, expired, wrong-project, unverified, disabled, and revoked-token tests.
- Firebase JWK/account-service outage tests; all must fail closed.
- Visitor, account, and global daily quota tests, concurrency, expiry, UTC reset, and unapproved-preview-branch tests.
- Ensure unauthorized and unverified users never reach Workers AI.
- Verify the new Firebase backend enablement flag is absent in production and preview until an approved release.
- Verify the frontend Firebase release switch remains false until an approved release.
- Verify the model call's intended Gateway routing and billing behavior, or explicitly document why direct Workers AI is retained.
- Verify no tokens, API keys, raw IP addresses, or raw UIDs appear in logs.
- Run full repository CI and review all changed files.
- Firebase email/password provider and authorized-domain checks were already completed read-only; do not repeat those checks unless the Firebase configuration changes.
- Verify that the Firebase project ID and Web API key match the existing EME Firebase Web app configuration.
- Complete synthetic-account sign-in, email verification, and real inference tests in an isolated preview only after separate approval.

A passing automated suite is necessary but does not by itself prove zero defects. No production deployment is authorized by this document.
