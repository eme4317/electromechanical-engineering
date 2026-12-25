# EME Zero-Cost Development Policy

**Effective date:** 2026-12-26  
**Budget ceiling:** 0 Ethiopian Birr (ETB)  
**Applies to:** website hosting, development, testing, backend services, learning content, media, analytics, email, storage and future platform features.

## 1. Non-negotiable budget rule

EME must be developed and maintained without spending money. Do not purchase, subscribe to, activate a paid trial that can convert to billing, or enable a billable feature. Do not enter payment-card details to unlock a service. No cost may be incurred without the owner's explicit approval; the default remains 0 ETB.

## 2. Preferred approach

- Keep the existing public website on its current free static hosting while it meets the project's needs.
- Prefer open-source software, browser-native features, static files and tools with genuinely usable free plans.
- Keep core tutorials, diagrams, assessments and learning resources freely accessible without an account.
- Avoid adding a backend unless it provides a clear educational benefit that cannot be delivered safely with the existing static site.
- Prefer no backend over an unreliable or insecure free backend.
- Keep the website usable when optional third-party services are unavailable.

## 3. Free-plan verification gate

Before adopting any external service, record and verify from current official documentation:

1. Whether a payment method is required.
2. Whether the plan can incur automatic charges or convert to a paid plan.
3. Usage limits, inactivity rules, pausing and deletion policies.
4. Email, storage, bandwidth, database and API limits relevant to EME.
5. Export, backup, restore and account-recovery options.
6. Data location, privacy terms and security responsibilities.
7. A practical exit path that avoids lock-in.

A service is not approved merely because it advertises a free tier. If its limits, billing behavior or data-recovery options are unclear, do not connect it to production.

## 4. Security and privacy

- Do not collect learner personal data until the purpose, privacy notice, retention and deletion process are ready.
- Never commit passwords, API secrets, service-role keys, tokens or private credentials.
- Do not place privileged credentials in browser code or public build artifacts.
- Require least privilege, access controls and tested authorization for any future account data.
- Do not use real learner data in development or automated tests.

## 5. Scope and accessibility

- Public learning content remains available without registration or payment.
- Do not introduce paid gates, subscriptions, wallet balances or payment processing as part of the free core platform.
- Make optional services fail gracefully; an outage must not disable static lessons.
- Prioritize mobile-friendly, low-bandwidth and accessible learning experiences.

## 6. Change control

Before any feature introduces a possible cost, present its purpose, alternatives, free-plan limitations and risks. Do not proceed with a billable action unless the owner explicitly approves it. Silence, a general request to continue, or approval of a design is not permission to spend money.

## 7. Current implementation status

This policy does not create or connect any external account. It does not configure a backend, collect learner data or authorize payments. The backend architecture remains a design proposal until a safe, genuinely zero-cost implementation is verified and explicitly approved.
