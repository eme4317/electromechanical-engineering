# EME AI Tutor — implementation and activation

## What is included
- `ai-tutor.html`, `ai-tutor.css`, and `ai-tutor.js`: responsive, English-first / Afaan Oromoo chat interface. The page uses the shared `site-language.js` controller so the language toggle, saved preference, translated labels and question placeholder stay synchronized.
- `functions/api/ai/chat.js`: Cloudflare Pages Function at `/api/ai/chat`; the model call stays server-side.
- `tests/ai-tutor.test.mjs`: request validation, origin, setup, model-call and failure tests.

## AI provider and cost guardrail
The initial model is `@cf/meta/llama-3.1-8b-instruct-fast`, which Cloudflare's May 8, 2026 model update lists as an active fast variant. Verify its current catalogue entry and pricing before changing models. Cloudflare documents 10,000 Neurons per day at no charge on Workers Free; exceeding the Free allocation causes further operations to fail unless the account upgrades to Workers Paid. EME must remain on Workers Free. Do not enable billing, add a payment method, upgrade, or accept paid usage. The function must treat quota errors as temporary unavailability and must never retry automatically.

Do not run live Workers AI inference during local development or CI. Cloudflare states that `wrangler dev` / `cf dev` inference calls count toward the same daily limits. Automated tests must use a mocked `AI` binding and must never call the real model. This protects the free daily allocation.

Cloudflare pricing and model availability can change. Re-check the official Workers AI pricing and model catalogue before changing models:
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers-ai/models/

## Cloudflare Pages Preview activation (required before live AI answers)
1. Open the Cloudflare dashboard and select the Pages project `electromechanical-engineering`.
2. Open Settings and explicitly select the **Preview** environment (not Production) before opening Bindings → Add → Workers AI.
3. Set the Variable name to exactly `AI`. Save only after the dashboard clearly identifies the Preview environment.
4. This Preview binding applies to **all Preview deployments in this Pages project**, not only the AI Tutor branch. To contain that shared scope, the Pages Function now fails closed unless Cloudflare's `CF_PAGES_BRANCH` is exactly `feature/eme-ai-tutor`; requests from `main` and every other preview branch are rejected before any model call. Production must remain without an AI binding.
5. Keep the account on the Workers Free plan. Do not enable billing, add a payment method, or upgrade. The free allocation is 10,000 Neurons per day; on Workers Free, further operations fail after the allowance is exhausted.
6. Trigger a new Preview deployment after saving the binding.
7. First verify that the AI Tutor Preview responds with the expected setup/error behavior. Only then perform a small, deliberate live inference test and monitor Neuron usage. Do not test from the production domain.

Do not add `EME_ALLOWED_ORIGIN` unless a specific need is established. The function already accepts HTTPS origins under this exact Pages project hostname, including hashed and branch Preview URLs, while rejecting lookalike domains.

Cloudflare documents Workers AI bindings for Pages Functions here:
https://developers.cloudflare.com/workers-ai/configuration/bindings/

## Security and limits
- The browser never receives a Cloudflare API token or model credential.
- Requests require the exact configured Origin, JSON content, a supported language, bounded message count and size, and a last user message.
- A small per-isolate IP throttle allows at most five requests per minute per observed IP. This is best-effort, not a globally consistent abuse-control system. In addition, the API rejects all deployments except the exact `feature/eme-ai-tutor` branch before checking or invoking the AI binding. This branch gate is an extra containment layer, not a substitute for keeping the binding in Preview only. Cloudflare documents that Workers Free requests beyond the 10,000-Neuron daily allocation fail rather than being billed on the Free plan. Never upgrade the account or add billing details to bypass this limit. Verify the dashboard still shows Workers Free before activation.
- No chat history is saved by this feature. Conversation state remains in the current browser page only.
- No automatic retries are made, to avoid multiplying model usage.
- Model output is educational and can be wrong. It must not be treated as certification, professional approval, or a safe substitute for electrical isolation, LOTO, site procedures, or qualified supervision.
- The function returns generic errors rather than exposing provider details.

## Current release status
The source implementation is prepared, but the AI binding must be added in the Cloudflare Pages dashboard before live inference works. Until then, the interface intentionally reports that setup is pending. A code commit alone does not activate the AI model.
