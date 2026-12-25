# EME Learning API — isolated prototype

This directory contains an **undeployed prototype** for a separate Cloudflare Worker API. It does not change or replace the existing public Cloudflare Pages website.

## Current scope

- Verify Firebase ID tokens using Google's published Secure Token signing keys.
- Query Firebase account state on authenticated requests and reject disabled accounts or tokens older than the account's `validSince` revocation boundary.
- Require the expected Firebase project audience and issuer.
- Require a non-empty subject, valid token timestamps and `email_verified: true`.
- Expose a health endpoint.
- Read or update a learner profile in D1, always using the verified token subject as `user_id`.
- Reject browser-supplied identity fields, unexpected profile fields, unsupported languages and oversized bodies.
- Apply exact-origin CORS when `ALLOWED_ORIGIN` is configured.

The prototype uses the open-source MIT-licensed `jose` package, pinned to version 6.3.1.

## Local tests

From this directory:

```sh
npm install --ignore-scripts --no-audit --no-fund
npm test
```

Tests use generated RSA keys and synthetic identities. They do not contact Firebase, create accounts, use real email addresses, or connect to a remote database.

## Runtime bindings required later

These are not configured yet:

- `FIREBASE_PROJECT_ID`: the Firebase project ID used as the token audience and issuer.
- `FIREBASE_WEB_API_KEY`: the Firebase project's Web API key used for the documented `accounts:lookup` account-status check. This is a client API key, not a service-account credential; apply Firebase API restrictions where supported.
- `ALLOWED_ORIGIN`: exactly `https://electromechanical-engineering.pages.dev` for the current production site.
- `DB`: a Cloudflare D1 binding pointing to the EME database.

Do not add project secrets or credentials to this repository. Do not create or deploy resources until the owner has reviewed the setup and explicitly approved the required account configuration.

## Deliberate limitations — not production-ready

- No Firebase project or client-side sign-up/sign-in interface exists yet.
- No Worker configuration, D1 binding, database instance, or deployment exists.
- Revocation and disabled-user checks use Firebase `accounts:lookup` and compare the token's `auth_time` with the account's `validSince` value. This adds a Firebase network request to every authenticated API request; network failures currently fail closed. This behavior still requires integration testing against a real synthetic Firebase project before production.
- No rate limiting, App Check enforcement, account deletion workflow, export workflow, backup/restore, or production monitoring is implemented.
- No account registration or email verification flow is implemented in this Worker. Firebase must perform email/password sign-in and send its built-in verification/reset emails; the Worker only accepts already-verified ID tokens.
- CORS is not an authentication mechanism. Every private request still requires a valid bearer token.
- D1 access is restricted to the token subject, but the complete API authorization test suite and security review are still outstanding.

**Do not deploy this prototype or collect real learner information.** Keep all public lessons and learning tools usable without an account.
