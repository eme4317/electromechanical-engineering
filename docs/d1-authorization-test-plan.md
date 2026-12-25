# EME D1 Authorization and Security Test Plan

**Status:** Test specification only. No live database or authentication provider is configured.

## Core rule

The Worker validates the session on every private request and derives the user ID from that trusted session. Never trust user IDs, roles, ownership claims, or permissions supplied by the browser. D1 has no Supabase-style Row Level Security, so authorization must be enforced in server-side Worker code. Every private SELECT, INSERT, UPDATE, and DELETE must be scoped to the session-derived user ID. Use prepared SQL parameters, not string concatenation.

## Synthetic test identities

Use two synthetic users, Alice and Bob, in a disposable local database. Do not use real names, email addresses, passwords, or learner records.

## Required tests

| Test | Expected result |
|---|---|
| Unauthenticated private read/write | HTTP 401; no private data returned or written |
| Alice reads her records | Only Alice's records returned |
| Alice requests Bob's record | HTTP 404 or 403; no Bob data disclosed |
| Alice updates or deletes Bob's record | Rejected; Bob's record unchanged |
| Alice submits Bob's user ID in JSON/path | Ignored or rejected; operation remains scoped to Alice |
| Learner submits admin role | Rejected; no privilege change |
| Duplicate progress/bookmark | Unique constraint prevents duplicate |
| Invalid progress status | Rejected by validation/database constraint |
| Negative or over-total assessment score | Rejected |
| Oversized request or fields | Rejected before database write |
| SQL injection test strings | Treated as data; no query manipulation |
| Expired/revoked session | HTTP 401 |
| Backend unavailable or D1 quota exhausted | Public lessons remain available; sync fails safely; no paid upgrade |
| Account deletion | All linked records deleted/anonymized per approved retention policy |

## Implementation requirements

1. Evaluate a maintained authentication library compatible with Workers and D1; Better Auth is a candidate, not yet approved.
2. Generate auth tables using the selected library's official migrations. Never create a custom password table or implement password/session cryptography.
3. Validate sessions server-side on every private endpoint.
4. Derive user identity only from the validated session.
5. Scope every learner-owned SQL statement to that identity.
6. Use prepared statements and strict request/body limits.
7. Rate-limit registration, sign-in, recovery, and write endpoints.
8. Store secrets in Cloudflare secret storage, never browser code or GitHub.
9. Keep public lessons and browser-only tools usable without accounts.
10. Test export and restore with synthetic data before any real learner data is stored.

## Release gate

Do not deploy public registration or collect learner data until all applicable tests pass automatically and the design receives a security review. A passing local prototype is not production readiness.
