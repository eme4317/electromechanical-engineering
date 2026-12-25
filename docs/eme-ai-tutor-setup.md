# EME AI Tutor — implementation and activation

## What is included
- `ai-tutor.html`, `ai-tutor.css`, and `ai-tutor.js`: responsive, English-first / Afaan Oromoo chat interface.
- `functions/api/ai/chat.js`: Cloudflare Pages Function at `/api/ai/chat`; the model call stays server-side.
- `tests/ai-tutor.test.mjs`: request validation, origin, setup, model-call and failure tests.

## AI provider and cost guardrail
The initial model is `@cf/meta/llama-3.1-8b-instruct-fast`. Cloudflare Workers AI currently documents a free allowance of 10,000 Neurons per day. The free allocation resets daily; usage beyond it requires the Workers Paid plan. EME must remain on the Free plan. Do not enable billing, add a payment method, upgrade, or accept paid usage. When the daily free allowance is exhausted, the tutor should display a temporary-unavailable message and wait for the reset.

Cloudflare pricing and model availability can change. Re-check the official Workers AI pricing and model catalogue before changing models:
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers-ai/models/

## Cloudflare Pages activation (required before live AI answers)
1. Open the Cloudflare dashboard and select the Pages project `electromechanical-engineering`.
2. Open Settings, select the Production environment, then open Bindings → Add → Workers AI.
3. Set the Variable name to exactly `AI`, then save the binding.
4. Keep the project on the Free plan. Do not add a payment method or upgrade.
5. In the Production environment's Variables and Secrets settings, set `EME_ALLOWED_ORIGIN` to `https://electromechanical-engineering.pages.dev` for Production. Use the exact preview origin only if preview testing is deliberately enabled.
6. Trigger a new Pages deployment after saving bindings/variables.
7. Test the live page and API from the production origin. Confirm a successful answer, then verify that the API returns a clear temporary-unavailable response when the binding is absent or quota is exhausted.

Cloudflare documents Workers AI bindings for Pages Functions here:
https://developers.cloudflare.com/workers-ai/configuration/bindings/

## Security and limits
- The browser never receives a Cloudflare API token or model credential.
- Requests require the exact configured Origin, JSON content, a supported language, bounded message count and size, and a last user message.
- A small per-isolate IP throttle allows at most five requests per minute per observed IP. This is best-effort, not a globally consistent abuse-control system. The Cloudflare daily free quota is the hard spending boundary; confirm account-level quota behavior and monitor usage before public promotion.
- No chat history is saved by this feature. Conversation state remains in the current browser page only.
- No automatic retries are made, to avoid multiplying model usage.
- Model output is educational and can be wrong. It must not be treated as certification, professional approval, or a safe substitute for electrical isolation, LOTO, site procedures, or qualified supervision.
- The function returns generic errors rather than exposing provider details.

## Current release status
The source implementation is prepared, but the AI binding must be added in the Cloudflare Pages dashboard before live inference works. Until then, the interface intentionally reports that setup is pending. A code commit alone does not activate the AI model.
