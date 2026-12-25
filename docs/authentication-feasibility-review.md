# EME Authentication Feasibility Review

**Review date:** 2026-12-26
**Status:** Research only. No package installed, Worker deployed, D1 database created, email domain onboarded, or user account configured.
**Budget constraint:** 0 ETB. Do not upgrade Cloudflare or subscribe to an email provider.

## Findings

### Better Auth and Cloudflare D1

Better Auth's official documentation describes native Cloudflare D1 support. Its Cloudflare guide documents the Workers runtime requirements, including Node.js compatibility and secure secret configuration. It also documents using the `CF-Connecting-IP` request header for client IP rate limiting in Workers.

Sources:
- https://better-auth.com/docs/guides/cloudflare
- https://better-auth.com/blog/1-5

**Assessment:** Better Auth is a technically plausible candidate for a local prototype with Workers + D1. This is not approval to install or deploy it. Before adoption, pin a supported version, review the current migration output, test session lifecycle and CSRF/origin protections, and verify all runtime requirements against EME's actual Worker configuration.

### Cloudflare Email Sending on the Free plan

Cloudflare's current Email Service documentation says Workers Free can send only to destination addresses verified in the account. Sending to arbitrary recipients requires the Workers Paid plan. Free verified-destination test sends are suitable for owner-only development checks, not public learner email verification or password recovery.

Sources:
- https://developers.cloudflare.com/email-service/
- https://developers.cloudflare.com/email-service/get-started/send-emails/
- https://developers.cloudflare.com/changelog/post/2026-11-24-email-sending-workers-free/

**Assessment:** Cloudflare Email Sending alone does not provide a 0 ETB production email path for arbitrary learner addresses on the Free plan.

## Decision

- Keep Better Auth as a candidate for a local synthetic-data prototype only.
- Do not enable public email/password registration.
- Do not claim email verification or password recovery is production-ready.
- Do not add an email provider or paid plan without explicit owner approval.
- Continue to keep EME public learning content available without accounts.
- Investigate passwordless or third-party free-tier options only after checking recipient restrictions, quotas, terms, data handling, and whether a custom domain is required.
- If no reliable free email path is available, defer accounts and continue improving browser-local learning features.

## Release gate

No real learner account or personal data may be collected until an authentication method, account recovery, abuse protection, privacy policy, backup/restore procedure, and cross-user authorization tests are all verified within the 0 ETB budget.
