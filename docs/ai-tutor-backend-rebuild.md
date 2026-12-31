# EME AI Tutor secure backend rebuild

**Status:** isolated development branch only. This document does not authorize a preview deployment, production setting change, merge, or production release.

## Scope and preservation

- Keep the live production website and lesson content unchanged. The development branch includes the Firebase sign-in UI on the AI Tutor page; it is not live.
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

The existing Durable Object allows five requests per visitor per 60-second window. The account-level check uses the same per-identity quota. A separate reserved Durable Object identity maintains one global daily request counter per Pages environment. Production and Preview use separate namespaces, so Preview does not consume Production's daily allowance. Shared IP addresses may share the visitor quota; account quotas apply across a user's devices. The daily counter limits request volume only; it is not a spending cap or proof of zero cost.

## Inference

Use the existing Pages Workers AI binding directly:

- Model: `@cf/zai-org/glm-4.7-flash`
- The current branch still calls the Workers AI binding directly. AI Gateway integration remains a separate design decision; the existing Gateway's `byok_only` setting does not block Workers AI binding requests, while its Workers AI billing mode is `postpaid`. If integrated, Gateway logging and limits would be additional controls, not a substitute for the Durable Object quotas or confirmation of the account's billing plan. The Gateway currently has request logging enabled; Cloudflare states that logs can contain the full prompt and response by default. Do not route learner conversations through it while that setting remains enabled unless payload logging is explicitly suppressed and verified. The current direct Workers AI path avoids that Gateway log exposure. Its configured five-requests-per-60-seconds Gateway rate limit is applied uniformly across that gateway, not independently per learner.
- Keep the bounded output token setting and safe error handling.
- Preserve bilingual behavior: English by default, Afaan Oromoo when the learner writes in Afaan Oromoo.
- GLM-4.7-Flash is listed as available on Workers Free, with a 10,000-Neuron daily free allocation. The daily allowance is not unlimited. On a Free plan, requests beyond the allowance fail; on a Paid plan, usage beyond the allowance can be billed.
- Because the account's Workers plan could not be confirmed through the available read-only API permissions, do not enable real inference until the account is verified as Free or an explicit spending limit is agreed.
- Retain engineering safety guidance, uncertainty handling, calculation transparency, and mobile-friendly answers.

## Pages Function environment requirements

The existing Pages project must already provide its Workers AI binding, Durable Object limiter binding, and HMAC secret. In addition to the legacy enablement flags, this rebuild requires a new explicit `AI_TUTOR_FIREBASE_AUTH_ENABLED=true` opt-in. It is currently absent and must remain unset until a separately approved release. This prevents the existing production flags from enabling the new backend automatically when the branch is merged. The frontend has a separate source-level `FIREBASE_AUTH_RELEASE_ENABLED` switch that is also false; the browser will not connect to Firebase or offer account creation until a separately approved release changes it. Firebase project ID and Web API key default to the existing EME Firebase Web app's public configuration. Optional environment overrides are supported, but no Cloudflare setting change is required or made by this branch. The existing Gateway ID is no longer used by this inference path and should not be removed from account settings until the backend and preview behavior have been reviewed.

## Frontend integration status

The development branch now includes a Firebase modular Web SDK client integration for the existing EME Website Firebase app. It supports email/password sign-in, account creation, verification-email delivery, verification refresh, and sign-out. The AI Tutor sends a Firebase ID token in the Authorization bearer header only after the client reports a verified email. Recent conversation messages remain in page memory and are not persisted by this API.

The production `ai-tutor.html` remains unchanged and does not yet contain this integration. The development preview has the Tutor disabled. The frontend refuses to initialize the live Firebase app on previews and also has a source-level `FIREBASE_AUTH_RELEASE_ENABLED=false` switch. Even after a merge, Firebase sign-in and account creation stay disabled until a separately approved release flips this switch on the exact production origin. The frontend integration is not considered verified until the browser checks and a separately approved synthetic-account end-to-end test pass.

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
- Verify Firebase email/password provider status and authorized domains in the existing Firebase project (read-only until explicitly authorized).
- Verify that the Firebase project ID and Web API key match the existing EME Firebase Web app configuration.
- Complete synthetic-account sign-in, email verification, and real inference tests in an isolated preview only after separate approval.

A passing automated suite is necessary but does not by itself prove zero defects. No production deployment is authorized by this document.
