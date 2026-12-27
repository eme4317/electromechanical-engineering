# Step 3 — Deep Quality Assurance Report

**Review date:** 2026-12-27  
**Repository:** `eme4317/electromechanical-engineering`  
**Production branch baseline:** `1d603912e3117b8be7ea4ef79e1d3764a6bc66b8`  
**QA branch:** `quality/step-3-deep-qa`  
**Draft pull request:** https://github.com/eme4317/electromechanical-engineering/pull/9

## Executive result

The repository-level audit was complete before this deeper pass. Deep Step 3 QA identified and corrected defects in the Practical Projects & Lab Reports workspace and the engineering calculators.

### Practical Projects & Lab Reports — four confirmed defects corrected

1. **Nested interface destruction:** the language switch wrote `textContent` to bilingual parent elements containing nested controls/results. This could erase nested DOM and make the workspace unusable. Language text now updates only on leaf elements; nested controls and results remain intact.
2. **Loss of learner work:** switching languages reset selected project/model values and could discard report work. The switch now snapshots and restores model inputs, author/date, report text and observation-entry fields; it retains the observation log and refreshes calculations and the report preview.
3. **Timezone date error:** the default report date used UTC via `toISOString()`, which can show the wrong calendar date near a timezone boundary. It now uses the device's local calendar date.
4. **Language-toggle accessibility state:** the lab workspace language control did not expose its selected state to assistive technology. It now updates `aria-pressed` (`true` for Afaan Oromoo, `false` for English), including when restoring the saved language preference.

Regression coverage checks language switching in both directions with populated model inputs, report fields, saved observations and unsaved observation-entry fields; a deterministic non-UTC test frozen just after UTC midnight to force the previous local calendar date; accessible toggle state; project defaults, valid/invalid input boundaries and recalculated outputs; and links from the Learning Library and Projects directory.

### Engineering calculators — worked steps and bilingual state corrected

- The four calculators now show the numeric substitution as well as the formula and answer: three-phase real power, motor full-load current estimate, shaft torque and synchronous speed.
- The three-phase power substitution explicitly converts watts to kilowatts.
- Calculated results are preserved and re-rendered when switching English/Afaan Oromoo.
- Empty, valid and invalid result states are handled separately so a language change does not replace an error message with the empty-result placeholder.
- Regression tests cover all four numerical outputs, substitutions, invalid power factor, zero shaft speed/frequency, bilingual result preservation and four viewport widths.

## Last completed full automated verification — passed on the previous code head

- Workflow: https://github.com/eme4317/electromechanical-engineering/actions/runs/52087476006
- Commit tested: `10947c43defa2f9d8f7a4de94bb4b97f09e8527f`
- Result: **success**
- This is historical evidence for the previous PR head, not a pass for the newer timezone-test corrections. The deterministic timezone and bidirectional state assertions were added afterward and require a fresh complete workflow run.
- Cloudflare Pages branch preview deployment: **success**
  https://quality-step-3-deep-qa.electromechanical-engineering.pages.dev/

The latest successful workflow completed:
- JavaScript syntax, AI Tutor and inline-script checks.
- Responsive browser/interaction tests, including the original lab-report language-switch and local-date checks. The deterministic UTC/local-midnight fixture and expanded round-trip assertions were added after this historical run and are awaiting fresh verification.
- Four engineering calculator worked-example, bilingual-state and invalid-input tests.
- Virtual laboratory model tests: DC circuit, induction motor speed/slip, hydraulic force, edge cases, bilingual state preservation and four viewport widths.
- Motor-starter regression tests: soft-starter current/torque estimates and validation, bilingual result preservation, star-delta current/torque comparison, interlock/safety markers and four viewport widths.
- Finite Element Analysis bilingual lesson regression: expanded Oromo technical sections, language-toggle/accessibility state and four viewport widths.
- ATS safety-boundary regression: source qualification, break-before-make, feedback/fault handling, independent interlock requirements, welded-contact warning, no-paralleling limitation, bilingual safety content and four viewport widths.
- PLC conveyor safety regression: stop/emergency-stop boundary, fault and restart cases, bilingual safety guidance, lockout/tagout and responsive widths. It detected and led to correction of a previously nonfunctional language button.
- Four interactive visual-media models, equations, language toggle, animation pause and reduced-motion checks.
- Advanced assessment tests: 16-question bank, topic/difficulty filters, numerical grading, worked feedback, Oromo toggle, new attempts and responsive widths.
- Transformer lesson tests: bilingual content, diagrams, accessibility labels, responsive layout, interactive calculations, assessment and language persistence.
- D1 schema/constraint tests and isolated Worker authentication/profile API tests.
- Local links, page IDs, sitemap, bilingual coverage/depth and eight-level curriculum audits.
- Published PR-preview verification: all **99 sitemap URLs returned HTTP 200**, with all latest-content markers present.
- Curriculum PDF delivery check: valid PDF signature and `application/pdf` content type, opens in a new tab and does not force an attachment download.
- The mobile smoke suite reported 12 tested pages and four viewport widths. The complete workflow, including the published PR-preview check, finished with **success** on commit `10947c43defa2f9d8f7a4de94bb4b97f09e8527f`. The deterministic timezone fixture, expanded round-trip assertions and accessible lab-report toggle-state test were added after that historical result and are not covered by it.

Additional audit output:
- **99/99** public pages contain paired English/Afaan Oromoo source markers.
- The curriculum audit passed for all **8 levels** and **72 linked lesson entries**.
- The approximate page-level translation-depth report found extractable Oromo text on all 99 pages and no page below its 25% text-volume review threshold. This is a structural approximation, not human proof that every technical paragraph is fully translated.

An earlier production-branch check also confirmed all 99 sitemap URLs returned HTTP 200 and latest-content markers were present. The latest full workflow above tests the PR preview for the unmerged changes; it does not imply that PR #9 is already in Production.

### Separate Cloudflare Workers Build warnings

The Cloudflare Pages deployment and the GitHub `validate-site` workflow are separate checks from Cloudflare Workers Builds. Pages preview verification passed on the QA branch, but the Cloudflare dashboard reports these separate Worker build failures:

- `eme-ai-tutor-limiter` failed on the current QA branch check (build [a025d3f2-64b3-4173-ae06-882883348d29](https://dash.cloudflare.com/a9937b3f00a10c6b9d343b36bdd1e589/workers/services/view/eme-ai-tutor-limiter/production/builds/a025d3f2-64b3-4173-ae06-882883348d29)) and on the current production `main` commit check (build [9fed8894-eab6-4e4b-bdaa-2040c32be3c7](https://dash.cloudflare.com/a9937b3f00a10c6b9d343b36bdd1e589/workers/services/view/eme-ai-tutor-limiter/production/builds/9fed8894-eab6-4e4b-bdaa-2040c32be3c7)).
- `electromechanical-engineering` also has a failed Worker build check on production `main` (build [4212b9a4-f855-4c94-9bef-1012d9248445](https://dash.cloudflare.com/a9937b3f00a10c6b9d343b36bdd1e589/workers/services/view/electromechanical-engineering/production/builds/4212b9a4-f855-4c94-9bef-1012d9248445)).

The repository's isolated Worker prototype is named `eme-learning-api-prototype` and its README explicitly describes it as undeployed. Available evidence does not establish that this prototype is either failed dashboard service or explain the build failures. Private Cloudflare build logs were not accessible through the connected GitHub access, so the root causes remain unresolved. Do not dismiss these failures, deploy the prototype, or treat successful Pages checks as proof that the separate Workers builds are healthy.

## Curriculum, lessons and learning tools sampled

The repository contains an eight-level engineering curriculum, 72 linked lesson entries and 99 public sitemap URLs. Automated checks validate curriculum structure, source-level bilingual markers, local links, IDs, sitemap consistency and selected content markers. These safeguards do not certify the technical correctness of every lesson.

Representative lesson topics sampled:
- Circuit analysis, electrical power and energy, motors and protection.
- Shaft design, pumps/compressors, thermodynamics and FEA.
- Instrumentation, PID/control, embedded systems and industrial automation.
- Condition monitoring, reliability, industrial safety and engineering practice.

Several worked calculations were independently checked and found plausible/correct within their stated assumptions, including DC nodal analysis, pump hydraulic/shaft power, shaft von Mises sizing and a simple FEA tie-bar calculation. All 16 questions in the Advanced Assessment bank were also reviewed; their numerical answers and explanations are consistent with the stated assumptions. This is still not a full lesson-by-lesson engineering certification.

## Learning tools sampled

- **Virtual laboratory:** three introductory models (DC circuit, induction motor speed/slip and hydraulic force). Dedicated automated tests verify default and boundary calculations, unit conversions, bilingual state preservation and four viewport widths. These are educational models, not physical commissioning tools.
- **Engineering calculators:** all four core calculators now have automated worked-substitution, invalid-input, bilingual-state and responsive tests. Further calculators and more specialist edge cases can be added later.
- **Assessment Centre:** 14 questions with progress, submission gating, scoring, explanations and reset.
- **Advanced Assessment:** 16 randomized questions across electrical, mechanical, automation and maintenance topics, with difficulty levels, numerical grading and feedback. Its question bank remains small for a complete learning platform.
- **Lab-report builder:** model calculations, observation logging, report preview and print/save workflow are covered by new automated regression tests.

## Bilingual quality

English remains the default language; Afaan Oromoo is optional. Automated checks confirm paired language markers on all 99 public pages and extractable Oromo text. They cannot verify technical terminology, naturalness or completeness. Some sampled lessons have substantial paired bilingual explanations; some advanced lessons still provide only a short Oromo summary while detailed technical content remains in English.

The Level 6 Finite Element Analysis lesson's hidden Afaan Oromoo version was expanded with additional technical sections on analysis types, element selection, material properties, mesh quality and singularities, and report contents. Its browser regression confirms the translated view is visible, the language toggle and accessibility state work, and four viewport widths do not overflow. The translated section contains approximately 973 words; this is a structural/content expansion, not proof of expert translation quality.

PR #8 is a separate Oromo-content expansion and remains unmerged. Human review by a fluent Afaan Oromoo speaker with electromechanical subject knowledge is still required before claiming translations are fully reviewed.

## Visual media and accessibility

The existing visual-media audit checks four interactive SVG models, accessible SVG titles/descriptions, control labels, bilingual markers, governing equations, reduced-motion support and user-initiated video links. The broader browser suite checks selected viewport widths, image alt text, IDs, metadata and horizontal overflow.

Human visual review is still required for technical accuracy, diagram labels, units, readability on small screens, color contrast, attribution and whether every visual supports the lesson.

## Projects and safety

Project pages sampled include Arduino ATS, DOL motor starter, star-delta starter, soft starter, PLC conveyor logic/design and centrifugal-pump performance. They include diagrams, operating logic, test scenarios and safety boundaries. Simulations and illustrative data must not be presented as real test evidence.

The ATS lesson now explicitly states that Arduino firmware must not be the sole protection against source overlap; it calls for independent hardware interlocking, welded-contact/feedback fault consideration, equipment/fault-rating coordination, neutral switching based on the earthing arrangement, and no utility-generator paralleling without a separately engineered synchronizing/protection system. A dedicated browser regression verifies the published safety requirements and bilingual rendering; it does not validate a real ATS circuit or controller.

The PLC conveyor lesson now adds risk-assessed safety-component requirements, makes clear that ordinary PLC software is not a safety-rated emergency-stop system, and explicitly covers unexpected restart prevention, lockout/tagout and not defeating guards. Its language-toggle regression exposed and the QA branch fixed a button that previously did not change the page language.

The additional soft-starter sample uses the expected first-order relationships Istart≈k·IDOL and Tstart≈k²·TDOL, explicitly noting their limits and load-dependent nonlinear behaviour. The star-delta material identifies the six-terminal / motor voltage requirements, electrical and mechanical interlocking, overload and short-circuit protection, and the hazard of simultaneous star/delta closure. The PLC conveyor design distinguishes normal PLC control from independent safety-rated functions and states that ordinary PLC logic must not replace emergency-stop or other certified safety functions.

No real electrical/mechanical build, energization, commissioning or safety certification was performed. Safety-critical projects still require qualified review of isolation, interlocks, protection, ratings, applicable standards, risk controls and supervised test procedures.

## Remaining deep-QA gates

| Area | Status | Remaining evidence |
|---|---|---|
| Lab-report language preservation | Automated regression passed | Manual exploratory testing on additional browsers/devices |
| Local report date | Non-UTC browser-context regression passed | Additional device/browser testing |
| Four engineering calculators | Worked examples, invalid inputs, bilingual state and responsive tests passed | More specialist formulas and professional review of assumptions |
| Engineering technical accuracy | Representative lesson sampling and 16 assessment answers reviewed | Broader lesson-by-lesson independent calculations and qualified review |
| Afaan Oromoo | 99/99 paired source markers; FEA Level 6 detailed Oromo section expanded and browser-tested; separate content expansion branch passes CI | Human language/technical review and remaining detailed translations |
| Diagrams and learning media | Automated visual audit and four-model browser checks passed | Human review of technical correctness, labels, units, legibility and attribution |
| Project safety | ATS and PLC safety boundaries expanded and browser regressions passed; other selected project pages sampled | Qualified professional review; supervised physical validation where appropriate |
| Virtual lab | Three basic models; DC, motor and hydraulic edge cases; bilingual state and responsive tests passed | More models, engineering validation of assumptions and expanded precision testing |
| Motor starter models | Soft-starter and star-delta calculations, safety markers, bilingual state and responsive regression tests passed | Broader engineering review and supervised physical validation where appropriate |
| Assessments | Automated checks passed; question bank still small | Broader question banks and progress/history checks |
| Android/accessibility | Automated responsive checks passed at selected widths | Real Android-device, keyboard, screen-reader, contrast and touch-target testing |
| Published website | Automated PR-preview verification and prior production HTTP checks passed | Independent manual navigation, PDF viewing, language switching and accessibility checks |

## Release and safety boundaries

- PR #9 is a draft and remains unmerged; Production has not been changed by this QA branch.
- PR #7 (technical lesson audit) and PR #8 (Oromo lesson expansion) are separate and remain unmerged.
- No paid service, subscription or physical engineering test was used for these corrections.
- Do not claim the full platform is technically certified, fully translated, physically tested or fully accessible based only on automated checks.


## Additional advanced interactive lesson regression coverage

A further QA pass added `tests/advanced-lesson-models.mjs` and wired it into the main browser-check workflow. It independently recomputes the advanced AC series-RL lesson's live reactance, impedance, current, lagging power factor and real power for both default and changed inputs. It also verifies the four-question quiz's complete-answer gate and keyed score, then exercises the dynamics/vibration model's natural frequency, damping ratio, underdamped/critical/overdamped classifications, zero-mass rejection, graph clearing, zero-frequency magnification and bilingual result preservation. Both lessons are checked at 360, 390, 768 and 1280 CSS-pixel viewport widths.

These are browser regression checks against the educational models and their stated idealised assumptions. They do not constitute independent validation of every derivation in either lesson, professional engineering review, physical measurement, or device testing on a real Android handset. The complete CI workflow passed on commit `ea5a4926476f9632f0037f46e4370c6bca77b1a3` (run [52078097344](https://github.com/eme4317/electromechanical-engineering/actions/runs/52078097344)), including the preview-content and sitemap HTTP checks. This result applies to the QA branch only; no production deployment or merge is authorised by this QA change.

## Final Step 3 head verification — 2026-12-27

The last full successful PR workflow recorded for Step 3 is [run 52087476006](https://github.com/eme4317/electromechanical-engineering/actions/runs/52087476006), which tested commit `10947c43defa2f9d8f7a4de94bb4b97f09e8527f`. The report previously referenced run 52081752771 while its associated PR snapshot already pointed at a different head; that reference was ambiguous and has been replaced with the commit-specific successful run. The current QA branch has since advanced with deterministic timezone and round-trip language-state test improvements; those newer changes remain pending a fresh complete run.

The PR currently contains 16 changed files and includes more than the lab-report language-preservation correction: engineering calculators, ATS safety-boundary content/tests, PLC conveyor safety content/tests, the FEA structural-simulation lesson/tests, mechanical calculation regressions, motor-starter models, virtual-laboratory tests, mobile smoke coverage and workflow/QA documentation. The earlier executive description of this PR as a focused lab-report correction should therefore not be read as a complete inventory of its scope.

The separate Cloudflare Workers build integration remains a distinct unresolved infrastructure warning. A passing GitHub Actions workflow or Pages preview does not establish that either separate Workers service is deployed or healthy. No Worker deployment, PR merge or production deployment is authorized by this report.

Manual Android-device testing, human accessibility review, and qualified engineering/language review remain outstanding as listed above.
