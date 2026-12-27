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

## Verified first-slice result

The assessment-history implementation and privacy disclosure passed the complete Step 4 workflow on commit `61523cb30fbb4f232b23e9798f439a80c31e24a9` (run [52079214426](https://github.com/eme4317/electromechanical-engineering/actions/runs/52079214426)), including browser regressions, D1 and isolated Worker tests, curriculum/link checks and Cloudflare Pages preview verification. The regression confirms that only attempt metadata is saved; question answers are not stored. Real Android-device and human accessibility review remain outstanding.

A separate Cloudflare Workers Build check for `eme-ai-tutor-limiter` failed on that same PR commit (build [e9469f0f-2f4a-4c62-a886-0e42ac9c3b96](https://dash.cloudflare.com/a9937b3f00a10c6b9d343b36bdd1e589/workers/services/view/eme-ai-tutor-limiter/production/builds/e9469f0f-2f4a-4c62-a886-0e42ac9c3b96)). This does not negate the successful Pages preview or `validate-site` workflow, but its root cause remains unresolved because the private Cloudflare build logs are not available here.

## Next vertical slice: unified learner dashboard

Extend the existing Learning System progress panel with a read-only summary of recent assessment attempts, best score and topic/difficulty metadata. Read only the browser-local assessment-history key, validate stored records, render learner-supplied values as text, preserve English-default/Afaan Oromoo-optional behavior, and keep lesson-progress reset independent from assessment-history clearing. Add automated coverage for invalid records, privacy boundaries, safe rendering, language changes, persistence and responsive widths.

## Next interactive laboratory slice

Added a fourth virtual laboratory experiment for balanced three-phase power. The model calculates apparent power, active power, reactive-power magnitude and power-factor angle from line-to-line RMS voltage, line RMS current and power factor. Its explicit assumptions are balanced sinusoidal load, displacement power factor and a lagging load; harmonics, unbalance, losses and leading-load sign are excluded. The experiment includes a labelled power triangle, bilingual controls, a worked default case and a safety boundary. Automated regression independently recomputes P, Q and S and checks unity power factor and mobile/desktop widths.

## Assessment bank expansion

Expanded the randomized advanced assessment bank from 16 to 20 questions and balanced it at five questions per discipline. Four new items cover ideal hydraulic cylinder force (Mechanical), normally-open digital contacts (Automation), MTTR and inherent availability (Maintenance). English and Afaan Oromoo question/feedback text is supplied, with worked calculations or unambiguous answer reasoning. The browser regression verifies 20 total questions, five per discipline, the one-question Electrical/Foundation filter and the randomized eight-question attempt.


## Fifth virtual laboratory experiment: ideal transformer
Added a fifth interactive experiment for the ideal single-phase transformer. Learners can vary primary voltage, primary turns, secondary turns and secondary load current; the model displays secondary voltage, ideal primary current, apparent power and turns ratio. The bilingual schematic, worked default case, assumptions and limitations are included. The browser regression checks step-down defaults, step-up operation, equal-turn ratio, ideal power balance, translated title and accessible diagram title. This is an ideal educational model only; it does not validate transformer ratings, insulation, temperature rise, protection or real-world suitability.


## Guided eight-level pathways and learner dashboard

Added an eight-level pathway view to the learning-system dashboard. Each level shows its curriculum focus, locally completed resource count, progress bar, next uncompleted lesson and a link to the full level curriculum. Recommendations are informational and do not lock content behind prerequisites. Progress is derived from the canonical learning registry and the existing browser-local completion record; it is not sent to a server. English and Afaan Oromoo labels and level summaries are provided. The browser regression checks all eight levels, registry-derived counts, recommendation advancement after completion, language switching and 360/390/768/1280 px layouts.

## Remaining acceptance work (not yet complete)

- Extend assessment coverage with additional reviewed questions and independent answer-key checks across the eight levels; the 20-question advanced bank and eight-question diagnostic are a foundation, not comprehensive coverage.
- Complete practical project workspaces with structured project briefs, requirements, risk controls, calculation/evidence records, observations, conclusions and exportable reports. Existing practical-project and portfolio pages must be audited and connected rather than duplicated.
- Audit the visual-media and virtual-lab catalogue against the curriculum so each major topic has accurate, accessible diagrams, plots, assumptions and meaningful exercises.
- Conduct a lesson-by-lesson technical Afaan Oromoo review with a fluent human reviewer; automated bilingual markers do not establish translation quality.
- Complete real Android-device, keyboard-only, screen-reader and contrast review. Automated Chromium checks cannot certify these.
- Re-run all branch CI after the latest changes and inspect the actual preview deployment. Keep any Cloudflare Worker build issue separate from the Pages site; do not deploy the isolated Worker prototype as part of this step.
- Step 4 remains a draft until all applicable acceptance items have evidence. No production merge or deployment is implied.


## Expanded balanced assessment bank

Expanded the bilingual bank from 20 to 32 questions, with eight questions per discipline. New coverage includes single-phase active power, induction-motor slip, parallel resistance, hydraulic pump power, shaft torsional shear stress, beam bending moment, linear transmitter scaling, ADC resolution, emergency-stop safety design, inherent availability, FMEA RPN and asset-specific vibration-trend response. Worked explanations state equations, units and key assumptions. The browser test now verifies 32 total questions, eight per discipline, existing Foundation filtering, numerical grading, worked feedback and responsive layouts. This remains a practice bank; it is not a formal qualification or certification examination.
