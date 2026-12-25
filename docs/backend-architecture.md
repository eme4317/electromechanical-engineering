# EME Backend Architecture — Proposed Design

**Status:** Design only. No backend project, credentials, database, student accounts, or payments have been configured.
**Website:** https://electromechanical-engineering.pages.dev/
**Principles:** free-first, secure-by-default, mobile-friendly, English-first with optional Afaan Oromoo, and preserve the existing static learning website.

## 1. Recommended starting architecture

Keep Cloudflare Pages as the public website host. Use a separate Supabase project for the first backend pilot because it provides PostgreSQL, authentication, and file storage in one service. The browser may use only the Supabase publishable/anonymous key; database Row Level Security (RLS) must enforce every user's permissions.

This is a provisional recommendation, not a claim that Supabase is already connected. Recheck current plan limits before launch. The Free plan currently includes a 500 MB database, 1 GB file storage and 50,000 monthly active users, but projects can pause after a week of inactivity and downloadable automatic backups are not included.

### Why not begin with Cloudflare D1 alone?

Cloudflare D1 and Workers fit the existing host and have useful free quotas, but D1 does not itself provide a complete student authentication and account-management system. Building secure identity, password recovery, roles, session handling and authorization from scratch would add avoidable risk. Reconsider a Cloudflare-native backend if the project later needs tighter platform consolidation and has the engineering capacity to maintain it.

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

- Enable RLS on every exposed table; default-deny access.
- Learners may read and change only their own profile, progress, bookmarks and assessment records.
- Public visitors may read only explicitly public catalogue content.
- Never trust a role, user ID, score, price or ownership claim supplied by browser code without server/database validation.
- Never place a Supabase secret/service-role key in HTML, JavaScript, GitHub, or a public environment variable.
- Keep privileged operations server-side; use narrowly scoped server functions only when necessary.
- Validate and bound all input; add rate limits and abuse controls to authentication and write endpoints.
- Use verified email identities for account recovery. Do not use recycled phone numbers as the sole identity proof.
- Require MFA for administrators when available; keep admin roles separate from ordinary profile-editable fields.
- Minimize personal data, define retention/deletion procedures, and update the privacy policy before collecting account data.
- Test both allowed and denied access for every RLS policy before deployment.

## 5. Free-plan and operational risks

- Supabase's built-in email sender is for testing: it sends only to authorized team addresses and is limited to 2 emails per hour. Public registration and password recovery require a configured custom SMTP provider or supported email hook. Do not launch public email sign-up until this is solved and tested.
- Free projects may pause after seven days of low activity. A paused project can interrupt sign-in and progress sync until restored.
- Free projects do not include downloadable automatic database backups. Before storing real learner records, establish and test an export/backup and restore procedure.
- Set usage alerts where available and review limits regularly. Do not enable paid services or incur charges without explicit approval.
- Keep public lessons available even if the backend is unavailable; show a clear sign-in/sync error rather than breaking the learning site.

## 6. Acceptance tests before any public launch

- A new learner can register, verify email, sign in, sign out and reset a password.
- A second learner cannot read, edit, delete or infer the first learner's private records.
- A signed-out visitor cannot access private progress or assessment history.
- A learner's progress survives browser refresh, a new session and a second device.
- English is the default; the user's optional Afaan Oromoo preference persists.
- Invalid, oversized and unexpected input is rejected safely.
- No secret key appears in the repository, page source, browser network responses or build artifacts.
- RLS tests prove both permitted and forbidden operations.
- Backup/export and restore are demonstrated before real records are collected.
- The static learning website remains usable when the backend is offline.

## 7. Implementation sequence

**Phase A — account and provider readiness:** create the backend project only after the owner confirms the provider and accepts its free-plan limitations; configure email delivery; keep all secrets out of the repository.

**Phase B — schema and RLS:** add versioned SQL migrations and automated policy tests before connecting the public website.

**Phase C — account UI:** add accessible sign-up/sign-in/reset pages and session-aware navigation without changing the public lesson access model.

**Phase D — learner dashboard:** implement progress, bookmarks and assessment history with cross-device verification.

**Phase E — administration and expansion:** only after security review, add instructor workflows; design community, commerce and payment integrations separately.

## 8. Decisions intentionally not made

- No live Supabase project has been created or linked.
- No email provider, SMTP account, payment provider or paid plan has been selected.
- No student data is being collected.
- No administrator account or role has been created.
- No checkout, subscription, wallet or money-handling feature is authorized by this design.

**Next technical milestone:** confirm that a free Supabase pilot is acceptable despite inactivity pausing and email-delivery setup, then create the database schema and RLS tests before adding any public registration interface.
