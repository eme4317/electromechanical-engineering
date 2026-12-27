# Step 3 — Deep Quality Assurance Report

**Review date:** 2026-12-27  
**Repository:** `eme4317/electromechanical-engineering`  
**Production branch baseline:** `b12204b290ba54b1d13922f972fa1696d08df6ab`  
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

## Latest full automated verification — passed on the current QA head

- Workflow: https://github.com/eme4317/electromechanical-engineering/actions/runs/52127590731
- Commit tested: `4747aa073d44c2cbc016468ba8f314eb8b0666eb`
- Result: **success**
- All workflow steps completed successfully: JavaScript syntax; AI Tutor API tests; inline scripts; responsive browser and interaction checks; D1 migration schema/constraints; isolated Worker authentication/profile API; local links, IDs and sitemap; bilingual depth; eight-level curriculum audit; published Pages Preview verification; and final checkout.
- Cloudflare Pages Preview deployment: **success**
  https://d0bb83ee.electromechanical-engineering.pages.dev/
- Cloudflare Worker Preview for `eme-ai-tutor-limiter`: **deployed**
  https://2d8cab43-eme-ai-tutor-limiter.oolmaakeessan-a99.workers.dev/
- The QA branch is now synchronized with `main`: zero commits behind, 96 commits ahead; PR #9 is mergeable but remains a draft and unmerged.
- This verifies the current QA branch and its Preview only. It does not authorize or imply a Production merge/deployment.

### Separate Cloudflare Workers build status

The current Step 3 QA branch's `eme-ai-tutor-limiter` Worker Preview build for commit `4747aa0` is **deployed**, with an isolated Preview URL:

https://2d8cab43-eme-ai-tutor-limiter.oolmaakeessan-a99.workers.dev/

This is separate from the Pages Preview and from Production. Earlier Worker build failures were recorded for older QA/main commits (`608c5f0` and the then-current `main` build). Their private Cloudflare logs were not accessible through the connected GitHub access, so their historical root causes remain undocumented. The successful current QA Preview build does not establish the health of the Production Worker or clear any historical Production build warning.

The repository's isolated Worker prototype is named `eme-learning-api-prototype` and its README explicitly describes it as undeployed. Available evidence does not establish that this prototype is either failed dashboard service or explain the older build failures. Do not dismiss those failures, deploy the prototype, or treat successful Pages checks as proof that every separate Workers service is healthy.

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

The latest Step 3 QA head is `4747aa073d44c2cbc016468ba8f314eb8b0666eb`. It includes a merge commit that brings the latest `main` security baseline into the QA branch while preserving the QA branch's isolated Durable Object Preview binding. The AI Tutor page's privacy disclosure was aligned with the current service behavior. PR #9 now targets base commit `b12204b290ba54b1d13922f972fa1696d08df6ab`, is zero commits behind `main`, and is mergeable; it remains a draft and unmerged.

The latest full successful PR workflow is run [52127590731](https://github.com/eme4317/electromechanical-engineering/actions/runs/52127590731), testing the exact head `4747aa073d44c2cbc016468ba8f314eb8b0666eb). All workflow steps passed, including the latest deterministic timezone and bidirectional state-preservation regressions, browser suite, D1 schema, isolated Worker API, local links/sitemap, bilingual depth, eight-level curriculum and published Pages Preview verification.

The Cloudflare Pages Preview for this head deployed successfully at https://d0bb83ee.electromechanical-engineering.pages.dev/. The `eme-ai-tutor-limiter` Worker Preview build also reports deployed at https://2d8cab43-eme-ai-tutor-limiter.oolmaakeessan-a99.workers.dev/. The Pages Preview and Worker Preview are not Production.

The PR's 18 changed files include the practical lab-report workspace, engineering calculators, ATS safety-boundary content/tests, PLC conveyor safety content/tests, FEA bilingual lesson/tests, mechanical calculation regressions, motor-starter models, virtual-laboratory tests, workflow/QA documentation and Worker Preview configuration. The earlier executive description of this PR as a focused lab-report correction should therefore not be read as a complete inventory of its scope.

Manual Android-device testing, human accessibility review, fluent Afaan Oromoo technical review, qualified engineering review and real-world supervised hardware validation remain outstanding. The platform is not technically certified, fully translated, physically tested or fully accessible based on automated checks alone.

No PR merge or Production deployment is authorized by this QA work. Keep the AI Tutor disabled until its Preview/Production bindings, secrets, cost safeguards and activation approval are independently verified.


## Current Step 3 verification status — 2026-12-27
This section supersedes earlier head, workflow-run and Preview references above.

- Latest Step 3 QA head: `127c0443d9d812e48dd34118078926c667f9b0dc`.
- Full website CI [run #1198](https://github.com/eme4317/electromechanical-engineering/actions/runs/52132029429) passed on that exact head, including the practical-project workspace regression, responsive browser checks, D1 schema, isolated Worker API, links/sitemap, bilingual depth, eight-level curriculum and live Preview verification.
- The practical workspace test covers DC/motor/hydraulic calculations, report fields, observation logging, safe text rendering, language preservation, reset and four viewport widths.
- Cloudflare Pages Preview deployed: https://8ceed122.electromechanical-engineering.pages.dev/
- The isolated `eme-ai-tutor-limiter` Worker Preview reports deployed: https://52117470-eme-ai-tutor-limiter.oolmaakeessan-a99.workers.dev/
- PR #9 remains draft and unmerged. These are Preview deployments only; no Production merge or deployment is authorized.
- Real Android-device, human accessibility, fluent Afaan Oromoo technical and qualified engineering reviews remain outstanding.


## Latest branch-tip verification — 2026-12-27
The latest Step 3 application-code head remains `127c0443d9d812e48dd34118078926c667f9b0dc`; subsequent commits refreshed documentation and CI verification only. The current Step 3 branch tip is `62b4d4a57fd735f843f4cae820412985aa5c9e01`.

- Full website CI [run #1209](https://github.com/eme4317/electromechanical-engineering/actions/runs/52133671794) passed on the exact current branch tip.
- The workflow matched the Cloudflare Pages deployment comment to the exact PR head, verified 99 sitemap URLs returned HTTP 200, confirmed all configured content markers, and passed mobile smoke against the same commit-specific Preview: https://e66ca1cc.electromechanical-engineering.pages.dev/
- Workflow logs contain no GitHub Actions Node.js deprecation, `punycode`, or Git default-branch initialization warnings.
- PR #9 remains open, draft and unmerged. No Production Pages or Worker deployment is authorized.
