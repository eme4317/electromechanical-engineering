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


### Firebase Authentication on the no-cost Spark plan

Firebase's official documentation currently lists these Spark email quotas:
- Address verification: 1,000 emails/day.
- Password reset: 150 emails/day.
- Email-link sign-in: 5 emails/day (not selected).
- Most sign-in providers: 3,000 daily active users under the current no-cost Spark limit.

Firebase Authentication provides built-in account-management emails for verification and password reset. This avoids needing Brevo or another custom SMTP sender for the initial email/password flow. Firebase states Authentication (most options) is a no-cost product on Spark, and the Spark plan does not require billing information for most no-cost products.

Sources:
- https://firebase.google.com/docs/auth/limits
- https://firebase.google.com/docs/auth/customize-auth-emails
- https://firebase.google.com/docs/projects/billing/firebase-pricing-plans

**Important limitations:** quotas are subject to change and abuse protections; phone/SMS verification is not included as a free substitute. A custom email domain is optional for branding, not required to use Firebase's default account-management email flow. Do not add a paid Blaze billing account. Confirm the project remains on Spark and set conservative usage monitoring before any public launch.

### Brevo is not a suitable primary choice without a custom domain

Brevo advertises a free 300-email/day plan with transactional email, but its own guidance says free email domains such as Gmail cannot be authenticated and recommends a domain the sender owns and controls. EME currently has no confirmed owned custom domain, and purchasing one would violate the 0 ETB constraint. Therefore, do not select Brevo as the primary account-email provider unless EME later obtains a free, owned domain with DNS control at no cost.

Sources:
- https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans
- https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-Brevo-code-DKIM-DMARC
- https://help.brevo.com/hc/en-us/articles/17286219877778-FAQs-About-domain-authentication-Brevo-code-DKIM-DMARC


### Worker prototype: account revocation and disabled-account checks

The isolated Worker prototype now performs two checks before accepting an authenticated learner API request:
1. Verify the Firebase ID token signature, issuer, audience, expiry, issue time, subject and verified-email claim using Google's published Secure Token JWKs.
2. Call the documented Firebase Identity Toolkit `accounts:lookup` endpoint using the presented ID token. Reject the request if the account is missing, disabled, email is unverified, the returned UID differs from the token subject, or the token's `auth_time` is earlier than the account's `validSince` revocation boundary.

This provides a practical revocation/disabled-account check without storing a Firebase service-account private key in the Worker. It adds an external Firebase request to each authenticated API call, so availability, quotas, latency and error handling must be tested. The Web API key is not a service-account secret; restrict it where Firebase supports API restrictions. A lookup failure is fail-closed in the prototype.

Source:
- https://firebase.google.com/docs/reference/rest/auth#section-accounts-lookup

The automated tests now include revoked-token and disabled-account cases using synthetic account responses. Real Firebase integration remains untested because no Firebase project has been created.

## Updated recommendation

- **Leading candidate:** Firebase Authentication Spark for email/password identity and built-in verification/reset emails; Cloudflare Workers + D1 for learner application data.
- **Not approved for production yet:** Firebase must pass a Worker-side ID-token verification prototype, cross-user isolation tests, expiry/revocation strategy, abuse controls and privacy review.

### Session and revocation limitation

Firebase ID tokens are short-lived (about one hour), while refresh tokens are long-lived. Firebase documents that ordinary JWT verification does not by itself detect a revoked ID token; revocation checking requires an additional request to Firebase Authentication (the Admin SDK's `checkRevoked` behavior). A Worker implementation must not claim immediate revocation unless that check is actually implemented and tested. The prototype must decide whether to use a secure revocation-status lookup or explicitly accept and document the maximum one-hour ID-token exposure window, with additional server-side account-disable controls for EME records. This is a release-gate issue, not a detail to ignore.

Source:
- https://firebase.google.com/docs/auth/admin/verify-id-tokens
- https://firebase.google.com/docs/auth/admin/manage-sessions
- **Fallback:** Keep public lessons account-free and defer accounts if Firebase's free quotas, terms or operational behavior are unsuitable.
- **Not selected:** Brevo until a free owned sender domain is available.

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
