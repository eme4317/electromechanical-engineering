# EME Learning API — isolated prototype

This directory contains an **undeployed prototype** for a separate Cloudflare Worker API. It does not change or replace the existing public Cloudflare Pages website.

## Current scope

- Verify Firebase ID tokens using Google's published Secure Token signing keys.
- Query Firebase account state on authenticated requests and reject disabled accounts or tokens older than the account's `validSince` revocation boundary.
- Require the expected Firebase project audience and issuer.
- Require a non-empty subject, valid token timestamps and `email_verified: true`.
- Expose a health endpoint.
- Read or update a learner profile in D1, always using the verified token subject as `user_id`.
- Read and update lesson progress, list/add/remove bookmarks, and record/list assessment attempts, always scoped to the verified learner ID.
- Reject browser-supplied identity fields, unexpected profile fields, unsupported languages and oversized bodies.
- Apply exact-origin CORS when `ALLOWED_ORIGIN` is configured.
- Apply a pre-authentication per-IP abuse threshold before Firebase token/account lookups.
- Apply a per-verified-UID learner API threshold before any D1 access; writes consume twice the weight of reads.
- Return HTTP 429 with `Retry-After: 60` when a configured threshold is reached, and fail closed with HTTP 503 if limiter bindings are missing or unavailable.

The prototype uses the open-source MIT-licensed `jose` package, pinned to version 6.3.1.

## Local tests

From this directory:

```sh
npm install --no-audit --no-fund
npm test
npm run test:local
```

The unit tests use generated RSA keys and synthetic identities. They do not contact Firebase, create accounts, use real email addresses, or connect to a remote database. The local integration test starts Wrangler with a local-only D1 binding and applies the repository migration; it does not create or access a remote Cloudflare database.


## Prototype API routes

All routes below require a Firebase ID token in the `Authorization: Bearer <ID_TOKEN>` header. The Worker derives the learner ID from the verified token; callers must never submit a `user_id`.

| Route | Methods | Purpose |
|---|---|---|
| `/api/me` | GET | Read the signed-in learner's profile |
| `/api/me/profile` | POST | Update display name and preferred language (`en` or `om`) |
| `/api/me/progress` | GET, POST | List progress or upsert one resource status |
| `/api/me/bookmarks` | GET, POST, DELETE | List, add or remove a resource bookmark |
| `/api/me/assessments` | GET, POST | List recent attempts or record a score |

Resource keys are limited to 160 safe identifier characters. Assessment totals are limited to 200 questions and scores cannot exceed the total. List endpoints have server-enforced limits. Assessment records store scores and totals only, not question answers. Scores are submitted by the client and are therefore self-reported, not independently verified; never use them for certification, prizes, ranking or other high-stakes decisions without server-side assessment validation.

## Rate limiting behavior

The prototype declares two Cloudflare Workers Rate Limiting bindings:

- `AUTH_IP_LIMITER`: 120 requests per 60 seconds per client IP, checked before Firebase token verification and Firebase account-status lookup. The IP is converted to an HMAC-SHA-256 pseudonymous key using a Worker secret; the raw IP is not used as the limiter key.
- `LEARNER_UID_LIMITER`: 120 weighted units per 60 seconds per verified Firebase UID. Reads consume one unit; writes and deletes consume two.

The IP threshold is deliberately generous because mobile carriers, schools, workplaces, and households can share public IP addresses. It is still a coarse pre-authentication abuse control, not a way to identify a person. The UID threshold is the primary per-learner control.

Cloudflare's built-in Rate Limiting API is approximate and local to each Cloudflare location; requests may exceed a configured threshold while counters synchronize, and different locations do not share a global counter. It is abuse friction, not a strict global quota or a guaranteed spending cap. The configured namespace IDs must be checked for uniqueness in the Cloudflare account before any deployment. These bindings are declarative only; this change does not create or deploy Cloudflare resources.

## Runtime bindings required later

These are not configured yet:

- `FIREBASE_PROJECT_ID`: the Firebase project ID used as the token audience and issuer.
- `RATE_LIMIT_KEY_SECRET`: a Worker secret containing at least 32 random bytes, used to HMAC the pre-authentication IP into a pseudonymous limiter key. Never commit this value; rotating it resets IP-based limiter identities.
- `FIREBASE_WEB_API_KEY`: the Firebase project's Web API key used for the documented `accounts:lookup` account-status check. This is a client API key, not a service-account credential; apply Firebase API restrictions where supported.
- `ALLOWED_ORIGIN`: exactly `https://electromechanical-engineering.pages.dev` for the current production site.
- `DB`: a Cloudflare D1 binding pointing to the EME database.

Do not add project secrets or credentials to this repository. Do not create or deploy resources until the owner has reviewed the setup and explicitly approved the required account configuration.

## Deliberate limitations — not production-ready

- No Firebase project or client-side sign-up/sign-in interface exists yet.
- No Worker configuration, D1 binding, database instance, or deployment exists.
- Revocation and disabled-user checks use Firebase `accounts:lookup` and compare the token's `auth_time` with the account's `validSince` value. This adds a Firebase network request to every authenticated API request; network failures currently fail closed. This behavior still requires integration testing against a real synthetic Firebase project before production.
- The API prototype has approximate IP and verified-UID rate limits declared, but Cloudflare bindings have not been deployed or runtime-tested against the account. App Check enforcement, account deletion workflow, export workflow, backup/restore, and production monitoring remain outstanding.
- No account registration or email verification flow is implemented in this Worker. Firebase must perform email/password sign-in and send its built-in verification/reset emails; the Worker only accepts already-verified ID tokens.
- CORS is not an authentication mechanism. Every private request still requires a valid bearer token.
- D1 access for profiles, progress, bookmarks and assessment attempts is scoped to the verified token subject. Automated tests cover representative ownership, validation and score-boundary cases, but full cross-user integration testing and independent security review are still outstanding.

**Do not deploy this prototype or collect real learner information.** Keep all public lessons and learning tools usable without an account.
