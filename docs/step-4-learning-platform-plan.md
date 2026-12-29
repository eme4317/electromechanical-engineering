# Step 4 — Advanced Learning Platform Development

## Objective

Build a free, mobile-first learning experience on top of the existing eight-level EME curriculum. Step 4 is built on the Step 3 deep-QA baseline. PR #9 remains separate and draft for review; its tested quality changes are integrated into the Step 4 branch to prevent regression and duplicate merge conflicts.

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

A historical Cloudflare Workers Build check for `eme-ai-tutor-limiter` failed on an earlier PR commit (build [e9469f0f-2f4a-4c62-a886-0e42ac9c3b96](https://dash.cloudflare.com/a9937b3f00a10c6b9d343b36bdd1e589/workers/services/view/eme-ai-tutor-limiter/production/builds/e9469f0f-2f4a-4c62-a886-0e42ac9c3b96)). Its private logs remain unavailable, so that historical failure's root cause is undocumented. Subsequent isolated Worker Preview deployments succeeded on the current Worker code; this historical failure is not evidence of a current Preview build failure and does not establish Production health. The learner-account API is a separate, undeployed prototype.

## Completed vertical slice: unified learner dashboard

Implemented a read-only summary of recent assessment attempts, best score and topic/difficulty metadata in the Learning System dashboard. It reads only browser-local assessment-history metadata, validates stored records, renders learner-supplied values as text, preserves English-default/Afaan Oromoo-optional behavior, and keeps lesson-progress reset independent from assessment-history clearing. Automated regressions cover invalid records, privacy boundaries, safe rendering, language changes, persistence and responsive widths.

## Next interactive laboratory slice

Added a fourth virtual laboratory experiment for balanced three-phase power. The model calculates apparent power, active power, reactive-power magnitude and power-factor angle from line-to-line RMS voltage, line RMS current and power factor. Its explicit assumptions are balanced sinusoidal load, displacement power factor and a lagging load; harmonics, unbalance, losses and leading-load sign are excluded. The experiment includes a labelled power triangle, bilingual controls, a worked default case and a safety boundary. Automated regression independently recomputes P, Q and S and checks unity power factor and mobile/desktop widths.

## Assessment bank expansion

Expanded the randomized advanced assessment bank from 16 to 20 questions and balanced it at five questions per discipline. Four new items cover ideal hydraulic cylinder force (Mechanical), normally-open digital contacts (Automation), MTTR and inherent availability (Maintenance). English and Afaan Oromoo question/feedback text is supplied, with worked calculations or unambiguous answer reasoning. The browser regression verifies 20 total questions, five per discipline, the one-question Electrical/Foundation filter and the randomized eight-question attempt.


## Fifth virtual laboratory experiment: ideal transformer
Added a fifth interactive experiment for the ideal single-phase transformer. Learners can vary primary voltage, primary turns, secondary turns and secondary load current; the model displays secondary voltage, ideal primary current, apparent power and turns ratio. The bilingual schematic, worked default case, assumptions and limitations are included. The browser regression checks step-down defaults, step-up operation, equal-turn ratio, ideal power balance, translated title and accessible diagram title. This is an ideal educational model only; it does not validate transformer ratings, insulation, temperature rise, protection or real-world suitability.


## Guided eight-level pathways and learner dashboard

Added an eight-level pathway view to the learning-system dashboard. Each level shows its curriculum focus, locally completed resource count, progress bar, next uncompleted lesson and a link to the full level curriculum. Recommendations are informational and do not lock content behind prerequisites. Progress is derived from the canonical learning registry and the existing browser-local completion record; it is not sent to a server. English and Afaan Oromoo labels and level summaries are provided. The browser regression checks all eight levels, registry-derived counts, recommendation advancement after completion, language switching and 360/390/768/1280 px layouts.

## Remaining acceptance work (not yet complete)

- The 32-question advanced bank (eight per discipline), 14-question assessment centre and eight-question learning checkpoint are foundations, not comprehensive eight-level assessment coverage. Expand question banks and independently review answer keys across all eight levels.
- The core practical workspace now includes measurable requirements/acceptance criteria, risk controls, calculation results, observations, evidence records, conclusions and print/PDF reporting in English and Afaan Oromoo. Remaining work: create project-specific briefs and acceptance criteria for each curriculum project, add reviewed reference/measurement attachments, and audit other project/portfolio pages for overlap before linking.
- Audit the visual-media and virtual-lab catalogue against the curriculum so each major topic has accurate, accessible diagrams, plots, assumptions and meaningful exercises.
- Conduct a lesson-by-lesson technical Afaan Oromoo review with a fluent human reviewer; automated bilingual markers do not establish translation quality.
- Complete real Android-device, keyboard-only, screen-reader and contrast review. Automated Chromium checks cannot certify these.
- The latest integrated branch has passed full CI and exact-commit Preview checks. Every subsequent code or workflow change must rerun the complete suite. Keep the learner-account API prototype isolated; do not deploy it until Firebase, remote D1, security, cost safeguards and explicit authorization are in place.
- Step 4 remains a draft until all applicable acceptance items have evidence. No production merge or deployment is implied.


## Expanded balanced assessment bank

Expanded the bilingual bank from 20 to 32 questions, with eight questions per discipline. New coverage includes single-phase active power, induction-motor slip, parallel resistance, hydraulic pump power, shaft torsional shear stress, beam bending moment, linear transmitter scaling, ADC resolution, emergency-stop safety design, inherent availability, FMEA RPN and asset-specific vibration-trend response. Worked explanations state equations, units and key assumptions. The browser test now verifies 32 total questions, eight per discipline, existing Foundation filtering, numerical grading, worked feedback and responsive layouts. This remains a practice bank; it is not a formal qualification or certification examination.


## Integrated baseline and current verification — 2026-12-27

The current Step 4 branch combines the learner-progress work with the Step 3 quality fixes, the technical lesson audit, expanded Afaan Oromoo coverage, and cross-page language persistence. The integrated branch includes:

- Step 3 safety, calculator, FEA, PLC, motor-starter, mechanical-calculation and virtual-lab regressions.
- Step 4 guided pathways, progress, assessment history, 32-question assessment bank, practical project workspace and three-phase/transformer labs.
- Independent technical calculation checks and expanded Afaan Oromoo/glossary coverage.
- Shared language preference persistence across 15 page types, verified by a browser regression.
- A combined CI workflow that retrieves the Cloudflare Pages deployment comment, matches the commit-specific Preview URL to the exact PR head, verifies all sitemap URLs and runs mobile smoke against that same Preview.

Integrated Step 4 head: `266e42d4ad6da5cca38304baa253c23813c8c38a`, with Step 3 head `62b4d4a57fd735f843f4cae820412985aa5c9e01` as its second parent. Full website CI [run #1211](https://github.com/eme4317/electromechanical-engineering/actions/runs/52134095957) and AI Tutor security run [#84](https://github.com/eme4317/electromechanical-engineering/actions/runs/52134095912) passed on that exact integrated head. The workflow retrieved the Cloudflare Pages deployment comment, matched its commit to the exact PR head, verified 99 sitemap URLs returned HTTP 200 with all latest-content markers present, and passed mobile smoke against the same Preview: `https://54881d4a.electromechanical-engineering.pages.dev/`. The separate `eme-ai-tutor-limiter` Worker Preview reports deployed for this commit: `https://b1edfbd0-eme-ai-tutor-limiter.oolmaakeessan-a99.workers.dev/`. The learner-account API remains an undeployed prototype. The Step 4 branch is a descendant of Step 3 head `62b4d4a57fd735f843f4cae820412985aa5c9e01` and is zero commits behind that branch; this is branch integration only, not a merge into `main`. PR #10 remains a draft and unmerged; Production has not been changed.

The immediately preceding documentation-only head `766f02182ac0189a81665627512fb0fa7344d48f` also passed full website CI [run #1212](https://github.com/eme4317/electromechanical-engineering/actions/runs/52134539203) and AI Tutor security run [#85](https://github.com/eme4317/electromechanical-engineering/actions/runs/52134539229). Its exact Pages Preview `https://ea729a12.electromechanical-engineering.pages.dev/` and Worker Preview `https://b3ba9257-eme-ai-tutor-limiter.oolmaakeessan-a99.workers.dev/` both reported deployed. This was a documentation-only refresh and did not change application code.

PR #9 remains a separate draft. Step 4 includes its QA changes as an integration parent, so do not merge the same Step 3 commits twice. If the user later approves integration, preserve the order and evidence for the Step 3 and Step 4 PRs and verify the final merge candidate again.

Human acceptance remains outstanding: real Android-device testing, keyboard/screen-reader/contrast review, fluent Afaan Oromoo technical review, qualified engineering review of calculations and safety content, and confirmation of all Cloudflare bindings/secrets and 0 ETB billing safeguards. Learner progress and assessment history remain browser-local; Firebase project and Web app now exist; Google and Email/Password providers are enabled. An isolated client-auth adapter prototype is under review, but there is no public sign-in UI, account sync, export/deletion implementation, remote learner D1 database or deployed learner API. The AI Tutor must remain disabled until separately approved.
