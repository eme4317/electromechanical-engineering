# Step 3 — Deep Quality Assurance Report

**Review date:** 2026-12-27  
**Repository:** `eme4317/electromechanical-engineering`  
**Production branch at review:** `main`  
**Scope:** Deep QA reopened after the repository-level Step 3 audit. This report distinguishes automated evidence, sampled review, pending checks and work that requires human or physical validation.

## Executive result

The repository-level audit remains complete. The deeper QA pass has identified and corrected two issues in the Practical Projects & Lab Reports page on draft PR #9:

1. Changing the language reset the selected model inputs and risked discarding report work. The language switch now snapshots and restores model inputs, report fields, date and observation-entry fields; the observations array is retained and the calculated preview is refreshed.
2. The initial report date used UTC via `toISOString()`, which can show the wrong calendar date for a visitor near a timezone boundary. Initialization now uses the existing local-calendar-date helper.

A Playwright regression scenario has been added to the existing mobile smoke test. It changes model inputs, enters report content and an observation, switches language, then checks that the model, report fields and observation remain. The test has not yet been reported as passed: the GitHub Actions run for the latest commit is queued.

**Current change branch:** `quality/step-3-deep-qa`  
**Draft PR:** https://github.com/eme4317/electromechanical-engineering/pull/9  
**Latest commit at report creation:** `38d6c35848e1df67fa446f8627ea2920a072fdc2`

## Evidence already available

### Repository and published-site automation

- The repository contains an eight-level engineering curriculum and 72 linked lesson entries, with 99 public sitemap URLs in the prior audit.
- The existing CI workflow checks JavaScript syntax, inline scripts, browser interactions, responsive overflow at selected viewport widths, D1 schema, Worker tests, local links, duplicate IDs, image alt attributes, page metadata, sitemap consistency, bilingual source markers, translation depth and curriculum structure.
- Its published-site step checks latest-content markers and requires every sitemap URL to return HTTP 200.
- A previous successful production-branch run is recorded at https://github.com/eme4317/electromechanical-engineering/actions/runs/51916697671.
- A previous successful PR-branch run is recorded at https://github.com/eme4317/electromechanical-engineering/actions/runs/51992740513.
- These automated checks are not equivalent to a complete independent manual review of every page or a physical-device test.

### Learning models, calculations and assessments sampled previously

- Virtual laboratory sample models: DC circuit, induction-motor speed/slip and hydraulic cylinder force. Their default outputs and governing equations were checked and found internally consistent.
- Calculator page: three-phase real power, motor full-load current estimate, torque and synchronous speed. The formulas and basic input validation were checked; fuller worked substitutions and assumptions remain an improvement.
- Assessment Centre: 14 questions, progress tracking, complete-submission gate, score, explanations and reset were inspected.
- Advanced Assessment: 16 randomized questions across four disciplines and three difficulty levels; existing tests cover filters, numerical grading, worked feedback, Oromo toggle and selected viewport widths. The bank is still small for a full learning platform.
- Lab-report builder: the three model calculations and report/observation workflow were inspected. The language-reset and timezone-date issues are the two confirmed defects addressed by this PR.

### Engineering content and safety sampling

- Representative lessons previously sampled include circuit analysis, power/energy, motors, shaft design, pumps, FEA, automation, instrumentation, reliability, industrial safety and professional practice.
- Several worked calculations were independently checked and found plausible or correct within their stated assumptions.
- Project pages sampled include DOL starter, PLC conveyor, ATS and centrifugal-pump performance. They contain useful diagrams, operating steps, test cases and safety limits.
- The ATS, DOL and PLC pages are educational project material, not authorization to build, energize, commission or certify real equipment. Safety-critical work still requires qualified supervision and appropriate standards.

## Bilingual quality

English remains the default language and Afaan Oromoo is optional.

- The repository has automated bilingual source-marker and translation-depth checks. These are structural checks, not proof of translation accuracy.
- Some sampled lessons contain substantial paired English/Oromo sections; other advanced lessons have only a short Oromo summary while the detailed technical body remains English.
- Draft PR #8 expands Oromo technical coverage in selected lessons: https://github.com/eme4317/electromechanical-engineering/pull/8.
- Oromo terminology and technical explanations still require review by a fluent Afaan Oromoo speaker with electromechanical subject knowledge. Do not describe the translations as human-certified until that review is completed.

## Confirmed correction in this deep-QA branch

- Language switching preserves the selected project, model inputs, author/date, report text and observation-entry fields.
- Existing observations remain in the observation log and report preview.
- The calculated result is recomputed after language switching.
- Nested interface elements are protected from being removed by a parent translation update.
- Report-date initialization uses the visitor's local calendar date.
- A browser regression scenario has been added to `tests/mobile-smoke.mjs`.

### Verification status

- [x] Source correction committed to the isolated QA branch.
- [x] Regression scenario added to the existing Playwright smoke test.
- [x] Cloudflare Pages preview deployment reported successful for commit `38d6c35`.
- [x] Latest local browser regression suite passed, including the new lab-report language-preservation test.
- [x] D1 schema, isolated Worker API, local links/page IDs/sitemap, bilingual depth and curriculum checks passed in the latest workflow attempt.
- [x] Production live-site check confirmed all 99 sitemap URLs returned HTTP 200 and all latest-content markers were present.
- [ ] The first complete run failed only because its final browser smoke test targeted unchanged production while asserting the unmerged PR's new behavior. The workflow is now being corrected to target the Cloudflare branch preview for pull requests and production for main; a new full run is required to verify this routing.
- [ ] Independent browser interaction check against the deployed preview — not completed.
- [ ] Production branch and production deployment — unchanged by this draft PR.

Preview deployment:
- https://quality-step-3-deep-qa.electromechanical-engineering.pages.dev/
- https://quality-step-3-deep-qa.electromechanical-engineering.pages.dev/practical-projects-lab-reports.html

## Remaining deep-QA gates

| Area | Current status | Evidence needed to close |
|---|---|---|
| Lab-report language preservation | Fix committed; CI pending | Passing Playwright run on latest commit and preview interaction check |
| Local report date | Corrected in source | Passing browser regression in a non-UTC timezone |
| Technical accuracy across all lessons | Sampled only | Broader lesson-by-lesson independent calculations and qualified review where needed |
| Afaan Oromoo | Partially expanded | Human language and technical review; complete missing technical translations |
| Diagrams and learning media | Automated audit exists; sampled | Human check of labels, units, legibility, alt text, attribution and technical correctness |
| Physical project safety | Sampled only | Qualified professional review of risk controls, isolation, ratings, standards and test procedures |
| Virtual laboratory | Three simple models checked | Boundary, invalid-input, numerical precision and expanded-model tests |
| Calculators | Core formulas checked | Worked substitution, assumptions, units, rounding and edge-case tests |
| Assessments | Existing browser tests pass in prior runs; small banks | Answer-key audit, broader question banks, difficulty balance and learning-progress checks |
| Android and accessibility | Automated selected-page viewport checks | Real Android-device checks, keyboard/screen-reader review, contrast and touch-target inspection |
| Live website | Prior automated HTTP checks passed | Independent manual navigation, PDF-viewing, language, search and accessibility checks |

## Release and safety boundaries

- This report and PR #9 do not merge or deploy to Production.
- PR #7 (technical lesson audit) and PR #8 (Oromo lesson expansion) are separate draft pull requests and remain unmerged.
- No paid service, subscription, AI inference, or physical engineering test is required for this QA correction.
- Do not claim the entire educational platform is technically certified, fully translated, physically tested or fully accessible based only on automated checks.
