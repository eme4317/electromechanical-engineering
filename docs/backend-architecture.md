# EME Backend Architecture — Proposed Design

**Status:** Design only. No backend project, credentials, database, student accounts, or payments have been configured. Selected direction: Cloudflare Workers + D1, subject to free-tier and security validation.
**Website:** https://electromechanical-engineering.pages.dev/
**Principles:** free-first, secure-by-default, mobile-friendly, English-first with optional Afaan Oromoo, and preserve the existing static learning website.

## 1. Selected starting architecture

Keep Cloudflare Pages as the public website host and use Cloudflare Workers for server-side application logic with Cloudflare D1 as the SQL database. This is the selected direction because EME already uses Cloudflare Pages and the Workers Free plan includes a useful prototype allowance. D1 is available on the Free plan.

Current documented Free allowances include 100,000 Workers requests per day, 10 ms CPU time per request, and D1 quotas of 5 million rows read per day and 100,000 rows written per day. D1 has a 500 MB per-database size limit and 5 GB total account storage on Free. Limits can change; verify the dashboard and official pricing before launch. When a daily D1 quota is exceeded, queries stop working until the quota resets; do not upgrade automatically.

**Authentication is not included automatically by D1.** The leading candidate is Firebase Authentication on the no-cost Spark plan, with Cloudflare Workers + D1 retained for application APIs and learner records. Firebase's official limits currently list 1,000 verification emails/day and 150 password-reset emails/day on Spark, and email/password authentication is included in the no-cost product. These limits can change and must be rechecked before launch. The Worker must independently verify Firebase ID tokens and enforce per-user ownership on every D1 operation. Do not write custom password/session cryptography. Do not put service-account credentials in browser code or GitHub. Firebase is not yet configured or approved for production; complete a token-verification prototype, abuse-control review, privacy review and synthetic-user security tests first. Better Auth remains an alternative, not the current leading choice.

This is a design selection only. No Worker, D1 database, authentication service, email provider or student data has been configured. Do not enable a paid Workers plan. Keep usage within Free quotas and stop optional backend requests gracefully if limits are reached.

### Why split identity from learner data?

Firebase Authentication is being evaluated only for identity, password handling, email verification and password recovery. It does not replace D1 in this design. Cloudflare Workers remain the only public API for learner data, and D1 stores the learner profile, progress, bookmarks and assessment history. The Worker must verify Firebase ID tokens and scope every database query to the verified Firebase UID.

This split avoids building password storage or email delivery ourselves while keeping the existing website and learner records on Cloudflare. It introduces a second provider and its own free-tier limits, so the integration is only a candidate until a local prototype and security review pass. Do not enable Firebase paid billing (Blaze).

## 2. First release scope

Build in small, independently testable releases:

1. **Identity:** sign-up, sign-in, sign-out, email verification, password reset and session handling.
2. **Profiles:** display name, preferred interface language (English default; Afaan Oromoo optional), created date and account status. Do not collect unnecessary personal data.
3. **Learning progress:** per-user lesson completion, bookmarks and last-visited learning resource.
4. **Assessment history:** score, assessment identifier, attempt date, and limited result metadata. Never expose one learner's attempts to another learner.
5. **Instructor administration:** defer until account roles, audit trails and secure administrative workflows are tested.
6. **Community and store:** defer. Moderation, reporting, order management, tax/compliance and payment-provider approval need separate designs.

The existing tutorials, calculators, models and assessments must continue working for visitors who do not create an account. Accounts add synchronization; they must not become a gate around free public learning content.

## 3. Initial database model

Use UUID primary keys and UTC timestamps. Keep authentication credentials in the identity provider; never create a custom password table.

- **profiles:** id (same UUID as auth user), display_name, preferred_language (en or om), created_at, updated_at.
- **learning_resources:** stable resource_key, title/reference metadata, publication status. Public catalogue data can remain in static site files initially; only add this table if an admin publishing workflow is later approved.
- **lesson_progress:** id, user_id, resource_key, status, completed_at, updated_at; unique (user_id, resource_key).
- **bookmarks:** id, user_id, resource_key, created_at; unique (user_id, resource_key).
- **assessment_attempts:** id, user_id, assessment_key, score, total_questions, submitted_at, and carefully limited result metadata. Do not store full answers unless there is a clear educational need and retention policy.
- **audit_events** (later, restricted): actor, action, target, timestamp and minimal metadata for administrative actions. Never store passwords, access tokens or secret keys.

## 4. Mandatory security controls

- D1 does not provide Supabase-style Row Level Security (RLS). Enforce authorization in the Worker for every private operation.
- Validate the authentication session on every private request; derive the user ID only from that validated session.
- Scope every learner-owned SELECT, INSERT, UPDATE and DELETE to the session-derived user ID. Never trust a user ID, role, score, price or ownership claim supplied by browser code.
- Use prepared/bound SQL parameters; never concatenate untrusted input into SQL.
- Keep privileged operations server-side. Store secrets only in Cloudflare secret storage, never in HTML, JavaScript, GitHub, or public environment variables.
- Validate and bound all input; add rate limits and abuse controls to authentication and write endpoints.
- Use verified email identities for account recovery. Do not use recycled phone numbers as the sole identity proof.
- Require MFA for administrators when available; keep admin roles separate from ordinary profile-editable fields.
- Minimize personal data, define retention/deletion procedures, and update the privacy policy before collecting account data.
- Test both allowed and denied access for every RLS policy before deployment.

## 5. Free-plan and operational risks

- Workers and D1 Free quotas are limited, not unlimited. D1 quota exhaustion can interrupt database operations until the quota resets; fail safely and do not upgrade automatically.
- Authentication and email verification are separate from D1. Do not launch public registration until a maintained auth library and genuinely free, reliable email delivery/recovery path have been evaluated and tested.
- Establish and test an export/backup and restore procedure before storing real learner records.
- Monitor usage where available. Do not enable paid services or incur charges without explicit approval.
- Keep public lessons available even if the backend is unavailable; show a clear sign-in/sync error rather than breaking the learning site.

## 6. Acceptance tests before any public launch

- A new learner can register, verify email, sign in, sign out and reset a password.
- A second learner cannot read, edit, delete or infer the first learner's private records.
- A signed-out visitor cannot access private progress or assessment history.
- A learner's progress survives browser refresh, a new session and a second device.
- English is the default; the user's optional Afaan Oromoo preference persists.
- Invalid, oversized and unexpected input is rejected safely.
- No secret key appears in the repository, page source, browser network responses or build artifacts.
- Automated Worker authorization tests prove both permitted and forbidden operations, including cross-user isolation and expired/revoked-token behavior.
- Backup/export and restore are demonstrated before real records are collected.
- The static learning website remains usable when the backend is offline.

## 7. Implementation sequence

**Phase A — free-tier and account readiness:** verify the Cloudflare account remains on Free, document quota monitoring and fail-closed behavior, evaluate Better Auth compatibility with Workers + D1, and determine a genuinely free email-verification/recovery path. Do not create production student accounts until these are tested.

**Phase B — schema and authorization:** add versioned D1 SQL migrations and automated Worker authorization tests before connecting the public website. D1 has no RLS; enforce ownership checks in server-side code.

**Phase C — account UI:** add accessible sign-up/sign-in/reset pages and session-aware navigation without changing the public lesson access model.

**Phase D — learner dashboard:** implement progress, bookmarks and assessment history with cross-device verification.

**Phase E — administration and expansion:** only after security review, add instructor workflows; design community, commerce and payment integrations separately.

## 8. Decisions intentionally not made

- No live Supabase project has been created or linked.
- No email provider, SMTP account, payment provider or paid plan has been selected.
- No student data is being collected.
- No administrator account or role has been created.
- No checkout, subscription, wallet or money-handling feature is authorized by this design.

**Next technical milestone:** create versioned D1 SQL schema and authorization test plans as repository files only; then prototype locally with synthetic data. Do not connect a live database or publish registration until the owner approves the implementation and the zero-cost email/auth path is verified.
