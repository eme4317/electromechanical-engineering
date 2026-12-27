# Step 4 — Advanced Learning Platform Development

## Objective

Build a free, mobile-first learning experience on top of the existing eight-level EME curriculum. Step 4 runs on its own branch while Step 3 deep QA continues independently.

## Delivery principles

- Preserve the production site and all working learning resources.
- English remains the default; Afaan Oromoo remains optional.
- Keep the platform usable on small Android screens and desktop browsers.
- Use free/open technologies and browser-native capabilities; budget remains 0 ETB.
- Treat browser-local learner data as private and clearly disclose that it is not account-synced.
- Verify every interactive feature with automated tests and manual device/accessibility review.
- Never present educational simulations as certified engineering design or physical commissioning evidence.

## Step 4 workstreams

1. Learner progress and assessment history.
2. Interactive engineering laboratories and validated calculation models.
3. Larger, reviewed question banks and useful assessment feedback.
4. Learning dashboard and guided pathways across the eight curriculum levels.
5. Practical project workspaces, reports and evidence capture.
6. Accessible diagrams, plots, tables and explanatory media in lessons.
7. Human review of technical Afaan Oromoo translations.

## First vertical slice: assessment attempt history

Implemented in the draft PR:
- Save up to 10 completed assessment attempts in browser local storage.
- Show date, score, percentage, topic and difficulty.
- Persist history across reloads on the same browser/device.
- Allow learners to clear the history.
- Keep all history local; do not transmit it to the server.
- Keep the history summary synchronized with the selected language.
- Avoid recording duplicate attempts when the language toggle re-renders a graded attempt.

## Acceptance gates for this slice

- Browser regression verifies empty state, completed score, persistence after reload, topic metadata, language change, clear/reset and 360/390/768/1280 px viewport widths.
- CI passes on the Step 4 branch.
- Manual review confirms clear privacy wording, keyboard access, screen-reader labels and Android usability.
- No production merge or deployment until explicitly approved.

## Status

This is an incremental first slice, not completion of Step 4. The draft PR and CI status are the source of truth for its verification state.
