# EME Firebase learner-authentication foundation (prototype)

**Status: isolated development prototype; not connected to any public page and not deployed.**

This directory contains the first client-side Firebase Authentication adapter for the EME learner-account workstream.

## What it currently provides

- Firebase JavaScript modular SDK 13.5.1 from the official gstatic CDN.
- A named Firebase app for project 'eme-learning-platform'.
- Google sign-in via popup. The page must initialize authentication during startup and enable the Google button only after initialization; the popup call itself starts synchronously in the click handler to preserve mobile-browser user activation. This avoids Firebase's documented cross-origin redirect-storage problem for apps hosted outside Firebase Hosting; Android popup behavior still needs real-device testing.
- Email/password registration and sign-in.
- Verification-email sending and resend.
- Password-reset email requests.
- Sign-out and auth-state observation.
- ID-token retrieval only after email verification.
- Browser-session persistence; no manual token/profile storage.
- Safe, user-facing error messages rather than raw Firebase error text.

## Explicit non-features

- No public navigation link or learner-facing account UI. A noindex test-only harness is kept under `drafts/learner-auth-test.html` for controlled synthetic-account checks on the branch preview only.
- No import from production pages or scripts.
- No request to the undeployed learner Worker and no API base URL.
- No D1 writes, learner profile creation, progress synchronization, bookmarks, or assessment synchronization.
- No Firebase Analytics, Firestore, Storage, App Check, or service-account credentials.
- No deployment, Firebase Hosting, or production configuration change.

## Why it remains isolated

The EME account-data release gates remain mandatory and are being tracked in the Step 4 review workstream. Before public account UI or real learner data is enabled, EME still needs tested account export and deletion, backup/restore evidence, privacy and retention wording, abuse controls, cross-user integration tests, a real synthetic-project integration test, and independent security review. The current Worker is an undeployed prototype.

## Firebase configuration

The Firebase Web configuration embedded in the client module is public client configuration, not a private key. Firebase's security boundary must be enforced by Authentication and the backend; hiding the Web API key is not a security control. Never add Firebase service-account JSON, private keys, passwords, or user credentials to this repository.

The SDK version and CDN import style follow Firebase's current official CDN setup guidance. Google popup sign-in is chosen because Firebase documents that redirect sign-in on non-Firebase hosting needs additional same-origin/proxy configuration on browsers that block third-party storage. See https://firebase.google.com/docs/auth/web/redirect-best-practices. This project has no root npm build system, so browser-module CDN imports are used without introducing a bundler or changing Cloudflare Pages hosting.

## Isolated test harness

A noindex, unlinked test page is available at `/drafts/learner-auth-test.html` on the Cloudflare Pages branch preview. It exercises registration, email/password sign-in, Google popup sign-in, verification resend, password reset, sign-out, and verified-token retrieval. It never displays, stores, or transmits the ID token and does not call the learner API. Use only a disposable synthetic account; remove test accounts from Firebase Authentication after testing. The page is not linked from public EME navigation and must not be promoted to the production site.

## Manual validation still required

- Serve this prototype over HTTPS or localhost; do not open it as a file:// URL.
- Test only with designated synthetic accounts.
- Verify Google popup sign-in, registration, email verification, sign-in, password reset, sign-out, and tab-session behavior in supported mobile and desktop browsers. If popup behavior is unreliable on target mobile browsers, implement and test Firebase's documented Cloudflare Pages reverse-proxy option before switching to redirect sign-in.
- Do not connect it to the learner API until that API has a reviewed deployment URL and all account-data release gates have passed.
