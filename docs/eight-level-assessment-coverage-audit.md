# Eight-Level Assessment Coverage Audit

**Audit date:** 2026-12-28  
**Branch:** `feature/step-4-learning-progress`  
**Scope:** curriculum-level assessment coverage and its relationship to the shared advanced practice bank.  
**Status:** gap audit and acceptance plan; this document does not claim that assessment coverage is complete.

## Verified baseline

The shared `advanced-engineering-assessment.html` contains 32 bilingual practice questions: eight each for Electrical, Mechanical, Automation and Maintenance. It supports Foundation, Intermediate and Advanced difficulty, randomized attempts, worked explanations, discipline/difficulty filters and local attempt metadata. It does **not** currently tag questions to one of the eight curriculum levels or provide a level-specific filter. The existing 32-question bank is therefore not evidence of comprehensive eight-level assessment coverage.

The eight curriculum overview pages each contain assessment-related material, practical activities, project evidence or portfolio expectations. These are useful assessment specifications, but they are not interchangeable with a reviewed question bank or a complete level assessment package.

## Page-by-page audit

| Level | Curriculum page | Existing assessment evidence | Remaining assessment gap |
|---|---|---|---|
| 1 | `level-1-engineering-foundations.html` | Assignments/mastery checks, computational and practical evidence, worked examples, and five Afaan Oromoo practice questions with answers. | Add an equivalent reviewed English/Oromo level checkpoint, mark allocation, worked feedback and coverage map across mathematics, physics, measurement and computing. |
| 2 | `level-2-advanced-electrical-engineering.html` | Written analysis, practical/laboratory evidence, electrical diagrams, simulation and project documentation. | Create level-specific assessment cases covering circuits, machines, power systems, drives and protection; review numerical answers and safety boundaries. |
| 3 | `level-3-advanced-mechanical-engineering.html` | Mechanics/materials, machine-element, thermal-fluid and manufacturing evidence with quality criteria. | Add structured calculation/design cases and reviewed answer guidance for mechanics, shafts, bearings, fluids and thermal systems. |
| 4 | `level-4-electronics-instrumentation-control.html` | Electronics, instrumentation, control and project documentation exercises. | Add level-specific signal-conditioning, calibration, uncertainty, modelling and control-response assessments with worked solutions. |
| 5 | `level-5-industrial-automation-robotics-embedded.html` | Conveyor sequence, interlocks/permissives, fault-injection simulation and verification-plan evidence. | Add structured state-machine, I/O, communication, embedded and robotics assessment cases; preserve the distinction between ordinary PLC logic and safety-rated functions. |
| 6 | `level-6-electromechanical-design-simulation.html` | CAD, analysis, system-integration and final design-report portfolio requirements. | Add design-review and simulation-verification cases with explicit boundary conditions, mesh/time-step sensitivity, hand-checks and model limitations. |
| 7 | `level-7-maintenance-reliability.html` | Reliability metrics and industrial maintenance/reliability portfolio expectations. | Expand asset-history, condition-monitoring, FMEA, maintenance-planning and safety decision cases; avoid universal alarm thresholds or unsafe intervention advice. |
| 8 | `level-8-research-professional-practice.html` | Research/professional competence framework, prototype, validation, risk, cost, results and report evidence. | Add research-method, evidence-quality, uncertainty, ethics, standards, feasibility and capstone-review assessments with transparent rubrics. |

## Required completion sequence

1. Build a question-to-level coverage registry. Every item must have a primary curriculum level, topic, difficulty, question type, language pair, answer key, worked rationale and source/review status.
2. Define level outcomes and a coverage blueprint before writing more questions. Do not inflate question counts with near-duplicates.
3. Develop one level at a time. Start with Level 1; independently verify calculations, units, distractors, answer keys and Afaan Oromoo equivalence.
4. Provide formative checkpoints and a summative assessment per level, with clear attempt length, scoring, pass guidance and remediation links. Keep practice separate from accredited certification claims.
5. Add automated tests for question counts by level/topic/difficulty, bilingual parity, answer-key validity, numerical tolerances, randomization, scoring, language switching, persistence/privacy and mobile layouts.
6. Require qualified engineering review for technical content and a fluent Afaan Oromoo reviewer for translation quality. Automated tests cannot replace these reviews.
7. Re-run full website CI and verify the exact Cloudflare Pages Preview for every resulting commit. Keep Production unchanged until separately authorized.

## Acceptance rule

Do not mark the eight-level assessment system complete until every level has a reviewed blueprint, sufficient non-duplicative formative and summative items, validated answer keys and explanations, bilingual human review, automated regression evidence, and documented external review status. A passing CI run alone does not satisfy these requirements.

## Release boundary

This audit is documentation only. It does not change the question bank, curriculum pages, learner data, Cloudflare configuration, billing, Production deployment or AI Tutor activation.
