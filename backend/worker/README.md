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
- Reject browser-supplied identity fields, unexpected profile fields, unsupported languages and non-JSON request bodies.
- Read request bodies as streams with a strict byte limit; reject malformed content lengths and invalid UTF-8 before database access.
- Apply exact-origin CORS when `ALLOWED_ORIGIN` is configured.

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

## Runtime bindings required for a real deployment

A local-only `wrangler.toml` exists for tests. It uses a placeholder Firebase project ID and a placeholder D1 database ID with local migrations; it does not configure real Firebase credentials or a remote learner database. Production values are not configured:

- `FIREBASE_PROJECT_ID`: the real Firebase project ID used as the token audience and issuer (the local config's `eme-test-project` is only a placeholder).
- `FIREBASE_WEB_API_KEY`: the Firebase project's Web API key used for the documented `accounts:lookup` account-status check. This is a client API key, not a service-account credential; apply Firebase API restrictions where supported.
- `ALLOWED_ORIGIN`: the exact approved production site origin, verified against the live Pages domain at deployment time.
- `DB`: a Cloudflare D1 binding pointing to a deliberately created and reviewed remote EME database; the local placeholder binding is not a production database.

Do not add project secrets or credentials to this repository. Do not create or deploy resources until the owner has reviewed the setup and explicitly approved the required account configuration.

## Deliberate limitations — not production-ready

- The Firebase project exists and an isolated client-auth adapter prototype is now present under `prototypes/learner-auth`; it is not imported by public pages, has no public sign-up/sign-in interface, and is not connected to the learner Worker.
- A local-only Wrangler config with a placeholder D1 binding exists for local tests; no remote D1 database or deployed learner-account Worker exists.
- Revocation and disabled-user checks use Firebase `accounts:lookup` and compare the token's `auth_time` with the account's `validSince` value. This adds a Firebase network request to every authenticated API request; network failures currently fail closed. This behavior still requires integration testing against a real synthetic Firebase project before production.
- No rate limiting, App Check enforcement, account deletion workflow, export workflow, backup/restore, or production monitoring is implemented.
- No account registration or email verification flow is implemented in this Worker. Firebase must perform email/password sign-in and send its built-in verification/reset emails; the Worker only accepts already-verified ID tokens.
- CORS is not an authentication mechanism. Every private request still requires a valid bearer token.
- D1 access for profiles, progress, bookmarks and assessment attempts is scoped to the verified token subject. Automated tests cover representative ownership, validation and score-boundary cases, but full cross-user integration testing and independent security review are still outstanding.

**Do not deploy this prototype or collect real learner information.** Keep all public lessons and learning tools usable without an account.
