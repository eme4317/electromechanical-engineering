# EME Account Data Lifecycle and Recovery Plan

**Status:** Design and release-gate specification. An isolated learner profile/progress API prototype exists under `backend/worker` with synthetic unit tests and local-D1 integration tests; it is not deployed or configured for real learner accounts. The Firebase project and Web app have been created. An isolated Firebase client-auth adapter prototype exists in the review branch, but there is no public sign-in UI, remote learner D1 database, real learner account rollout, or real learner data collection.

**Separate service boundary:** The `eme-ai-tutor-limiter` Worker has a Production deployment for AI Tutor visitor-rate limiting, but the AI Tutor remains disabled. That Worker is not the learner-account backend and does not implement account export, account deletion, or learner-data recovery.
**Budget:** 0 ETB. Do not enable billing, paid tiers, R2, Durable Objects, paid email, or paid add-ons.
**Scope:** Future learner account export, deletion, recovery, and abuse controls for the isolated Worker prototype. A local-only Wrangler configuration with placeholder project/database identifiers exists for tests; it is not a production binding.

## 1. Learner data export

Proposed authenticated endpoint: `GET /api/me/export`.

- Require the same verified Firebase ID token and verified UID as every other private route.
- Return only the requesting learner's profile, progress, bookmarks, and assessment-attempt metadata.
- Use separate parameterized SELECT statements, each filtered by `user_id = verifiedUid`.
- Return a versioned JSON document with an export timestamp and schema identifier.
- Set `Content-Type: application/json`, `Cache-Control: no-store`, and a safe attachment filename.
- Do not include passwords, ID/refresh tokens, Firebase account secrets, or another learner's data.
- Bound each collection and define pagination or a hard export-size limit before production; do not silently truncate an export.
- Test with synthetic Alice and Bob records and assert no Bob data appears in Alice's export.

## 2. Account and learner-data deletion

Proposed authenticated endpoint: `POST /api/me/account/delete`.

Deletion is destructive and must require all of the following:
1. A valid verified Firebase ID token.
2. Recent reauthentication (target: `auth_time` within five minutes); stale sessions must be rejected and the user asked to sign in again.
3. An exact confirmation value in the request body, e.g. `DELETE MY EME ACCOUNT`.
4. No browser-supplied UID; derive ownership exclusively from the verified token.

Deletion order and failure handling:
- First run a D1 batch that deletes the user's assessment attempts, bookmarks, lesson progress, and profile, each with `WHERE user_id = ?` using the verified UID. Confirm D1 batch transactional behavior in local integration tests.
- Then call Firebase's documented `accounts:delete` REST endpoint using the same current ID token and configured Web API key.
- If Firebase deletion fails after D1 cleanup, return a distinct partial-completion response that says learner records have been deleted but identity deletion is pending. Do not claim full account deletion. Permit a safe retry while the identity still exists; ensure repeating the D1 deletes is harmless.
- If the Firebase identity is deleted successfully, return a completion response and do not log the token or personal data.
- Never delete another UID, allow an arbitrary UID in the body, or accept a GET request for deletion.
- Add tests for missing confirmation, stale auth_time, invalid identity, database failure before identity deletion, Firebase network/API failure after data cleanup, Firebase success, and idempotent retry.
- Confirm how account deletion affects backups and legal retention before production. Time Travel backups may retain prior database states within the retention window; explain this in the privacy notice and define an appropriate policy.

Official Firebase endpoint:
- https://firebase.google.com/docs/reference/rest/auth (POST `accounts:delete`, body contains the current user's `idToken`).

## 3. D1 backup and recovery

Cloudflare D1 Time Travel documentation states that it is always enabled, has no additional cost for history/restore, and retains up to seven days on Workers Free (30 days on Paid). It applies only to databases on the production storage subsystem; verify the database version before relying on it.

- Time Travel is point-in-time recovery, not a separate long-term off-site backup.
- Before any production database exists, document the exact database version and supported recovery method.
- Before migrations or destructive maintenance, record the current bookmark and migration state.
- Restore only after confirming the target timestamp/bookmark, database identity, and impact. Restore overwrites the database in place and cancels in-flight queries.
- Record the pre-restore bookmark so the restore can be undone if needed.
- Test restore in a disposable database before any production recovery.
- Do not use R2/Workflows for archival backups unless a genuinely free allowance is verified and explicitly approved; do not enable paid storage.
- No real learner records until export and restore have been demonstrated with synthetic data.

Official documentation:
- https://developers.cloudflare.com/d1/reference/time-travel/
- https://developers.cloudflare.com/d1/best-practices/local-development/

## 4. Abuse protection and rate limiting

Cloudflare Workers Rate Limiting bindings are documented as approximate and location-local. They can be useful as a best-effort guard, but they are not a strict global quota: counts synchronize in the background and requests can exceed thresholds. Strict global enforcement requires Durable Objects, which are not selected because the 0 ETB cost requirement must be protected.

- Do not describe approximate local rate limiting as a security boundary.
- Before adding a binding, verify its availability and cost on the actual Free plan from current official pricing/account documentation.
- If confirmed free, use it only as defense-in-depth for authenticated writes, export, and deletion; key by verified UID plus route, not only IP (mobile users may share IP addresses).
- If free availability cannot be confirmed, do not add the binding.
- Regardless of rate limiting, keep strict body-size validation, authentication, authorization, prepared SQL, bounded list queries, and safe quota-exhaustion responses.
- Do not add Durable Objects, paid WAF features, or paid services.

Official documentation:
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://developers.cloudflare.com/workers/platform/limits/

## 5. Production release gates

Do not create public account UI, deploy the Worker, create a remote D1 database, or collect real learner data until all are true:
- Export returns only the current user's complete bounded data.
- Deletion requires recent authentication and explicit confirmation; all learner rows and Firebase identity deletion behavior are tested.
- Partial failure and retry behavior are documented and tested.
- D1 restore has been demonstrated on a disposable database and backup retention is disclosed.
- Cross-user isolation, revoked/disabled sessions, input limits, CORS, and error handling pass automated tests.
- Rate protection is verified as genuinely free or a safe alternative is selected.
- Privacy notice, retention schedule, data export/deletion instructions, and operational contact are ready.
- Public lessons remain fully usable without an account, even when the backend is unavailable.
- Total cost remains 0 ETB and no billing account or paid plan is enabled.

## 6. Current implementation status

- Existing learner profile/progress API prototype: repository code and isolated tests exist, including streaming body-size limits, JSON content-type validation and token-derived ownership; the prototype Worker is not deployed as a Production learner-account service.
- Account export: not implemented.
- Account deletion: not implemented.
- Backup/recovery: design only; no remote D1 exists.
- AI Tutor visitor rate limiting: implemented in the separate `eme-ai-tutor-limiter` Worker using a Durable Object; it is not an account-data quota service. Account-specific export/deletion rate controls remain unimplemented.
- Firebase project and Web app: created; Google and Email/Password providers enabled; the Pages domain is authorized. An isolated client-auth adapter prototype exists in the review branch. Public authentication UI: not implemented or authorized.
- Production deployment: the AI Tutor limiter Worker exists in Production, but AI Tutor activation is not authorized. No learner-account Worker or remote learner D1 database is deployed.
