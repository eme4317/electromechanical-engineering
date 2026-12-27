# Step 3 — Deep Quality Assurance Report

**Review date:** 2026-12-27  
**Repository:** `eme4317/electromechanical-engineering`  
**Production branch baseline:** `1d603912e3117b8be7ea4ef79e1d3764a6bc66b8`  
**QA branch:** `quality/step-3-deep-qa`  
**Draft pull request:** https://github.com/eme4317/electromechanical-engineering/pull/9

## Executive result

The repository-level audit was complete before this deeper pass. The deeper Step 3 QA identified and corrected three related defects in Practical Projects & Lab Reports:

1. **Nested interface destruction:** the language switch wrote `textContent` to every bilingual element, including parent elements containing nested controls/results. This could erase nested DOM and make the workspace disappear or become unusable. Language text is now updated only on leaf elements, preserving nested controls and output elements.
2. **Loss of learner work:** switching languages reset selected project/model values and could discard report inputs. The switch now snapshots and restores project inputs, author/date, report text and observation-entry fields; it retains the observation log and refreshes calculations and the report preview.
3. **Timezone date error:** the default report date previously used UTC via `toISOString()`, which can display the wrong calendar date for a visitor near a timezone boundary. It now uses the device's local calendar date.

A Playwright regression test exercises the language switch with populated project inputs, report fields and observations. It also checks the default report date under a non-UTC timezone.

## Automated verification evidence

Latest completed full workflow at the time of this report:
- Run: https://github.com/eme4317/electromechanical-engineering/actions/runs/52068273964
- Commit tested: `94e88966eafb13d9c2085afe1d17cd2d375e4a03`
- Result: **success**
- Cloudflare Pages branch preview deployed successfully:
  https://quality-step-3-deep-qa.electromechanical-engineering.pages.dev/

The successful workflow completed:
- JavaScript syntax validation.
- EME AI Tutor function and test checks.
- Inline script validation across HTML pages.
- Responsive browser and interaction checks, including the lab-report language-preservation regression.
- D1 migration schema and constraint tests.
- Isolated Worker authentication/profile API tests.
- Local link, duplicate page-ID and sitemap validation.
- Bilingual coverage/depth reporting.
- Eight-level curriculum audit.
- Published-site verification against the PR branch preview, including all sitemap URLs and latest-content markers.

Earlier run `52067973972` verified the production website: all **99 sitemap URLs returned HTTP 200**, and all latest-content markers were present. Its final smoke test failed because it tried to assert an unmerged PR feature on unchanged production. The workflow was corrected to test the PR preview for pull requests and production for main; the latest full run `52068273964` then passed.

### Cloudflare build warning

Cloudflare Pages preview deployment succeeded. A separate Cloudflare Workers Build check for `eme-ai-tutor-limiter` remains failed on the QA branch; the same Worker Build check was also failed on the production `main` commit during this audit. This is a pre-existing separate Cloudflare service/build issue, not a failure of the Pages deployment or the successful `validate-site` workflow. Its private dashboard build logs were not accessible through this review, so the root cause is not asserted here.

## Curriculum, lessons and learning tools sampled

The repository contains an eight-level engineering curriculum, 72 linked lesson entries and 99 public sitemap URLs. Automated checks validate curriculum structure, source-level bilingual markers, local links, IDs, sitemap consistency and selected content markers. These are valuable safeguards but do not certify the technical correctness of every lesson.

Representative lesson topics sampled previously:
- Circuit analysis, electrical power and energy, motors and protection.
- Shaft design, pumps/compressors, thermodynamics and FEA.
- Instrumentation, PID/control, embedded systems and industrial automation.
- Condition monitoring, reliability, industrial safety and engineering practice.

Several worked calculations were independently checked and found plausible/correct within their stated assumptions. Examples include a DC nodal analysis, pump hydraulic/shaft power, shaft von Mises sizing and a simple FEA tie-bar calculation. This remains a sample, not a page-by-page engineering certification.

## Learning tools sampled

- **Virtual laboratory:** three introductory models (DC circuit, induction motor speed/slip, hydraulic force). Sample outputs and equations were checked. The models are educational and not physical commissioning tools.
- **Calculators:** three-phase real power, motor current estimate, torque and synchronous speed. Governing equations and basic validation were checked. More worked substitutions, explicit assumptions and edge-case tests remain worthwhile.
- **Assessment Centre:** 14 questions with progress, submission gating, scoring, explanations and reset.
- **Advanced Assessment:** 16 randomized questions across electrical, mechanical, automation and maintenance topics, with difficulty levels, numerical grading and feedback. The bank is small for a complete learning platform.
- **Lab-report builder:** model calculations, observation logging, report preview and print/save workflow were sampled. The three defects above were addressed in the QA branch.

## Bilingual quality

English remains the default language; Afaan Oromoo is optional. Automated checks confirm structural language markers and report translation depth, but they cannot verify technical terminology, naturalness or completeness. Some lessons have substantial paired bilingual explanations; some advanced lessons still provide only a short Oromo summary while detailed technical content remains in English. PR #8 is a separate Oromo-content expansion and remains unmerged.

Human review by a fluent Afaan Oromoo speaker with electromechanical subject knowledge is still required before claiming the translations are fully reviewed.

## Visual media and accessibility

The existing visual-media audit checks four interactive SVG models, accessible SVG titles/descriptions, control labels, bilingual markers, governing equations, reduced-motion support and user-initiated video links. Other page-level automated checks inspect image alt text, IDs, metadata and responsive overflow.

A human visual review is still required for technical accuracy, diagram labels, units, readability on small screens, color contrast, attribution and whether every visual actually supports the lesson.

## Projects and safety

Project pages sampled include ATS, DOL motor starter, PLC conveyor and centrifugal-pump performance. They include diagrams, operating logic, test scenarios and safety boundaries. Simulations and illustrative data must not be presented as real test evidence.

No real electrical/mechanical build, energization, commissioning or safety certification was performed. Safety-critical projects still require qualified review of isolation, interlocks, protection, ratings, applicable standards, risk controls and supervised test procedures.

## Remaining deep-QA gates

| Area | Status | Remaining evidence |
|---|---|---|
| Lab-report language preservation | Automated regression passed in latest full workflow | Manual exploratory testing on additional browsers/devices |
| Local report date | Local-date implementation; non-UTC regression added | Latest workflow result for the newly added timezone test |
| Engineering technical accuracy | Representative sampling only | Broader lesson-by-lesson independent calculation and qualified review |
| Afaan Oromoo | Structurally checked; partially expanded | Human language/technical review and missing detailed translations |
| Diagrams and learning media | Automated audit plus samples | Human review of technical correctness, labels, units, legibility and attribution |
| Project safety | Selected project pages sampled | Qualified professional review; supervised physical validation where appropriate |
| Virtual lab | Three basic models checked | More models, boundary/invalid-input and precision testing |
| Calculators | Core formulas checked | Worked substitutions, assumptions, units, rounding and edge cases |
| Assessments | Browser checks passed; small question banks | Full answer-key audit, broader question banks and progress/history checks |
| Android/accessibility | Automated responsive checks passed at selected widths | Real Android-device, keyboard, screen-reader, contrast and touch-target testing |
| Published website | Automated branch-preview and prior production HTTP checks passed | Independent manual navigation, PDF viewing, language switching and accessibility checks |

## Release and safety boundaries

- PR #9 is a draft and remains unmerged; production has not been changed by this QA branch.
- PR #7 (technical lesson audit) and PR #8 (Oromo lesson expansion) are separate and remain unmerged.
- No paid service, subscription or physical engineering test was used for these corrections.
- Do not claim the full platform is technically certified, fully translated, physically tested or fully accessible based only on automated checks.
