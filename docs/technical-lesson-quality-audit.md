# Step 4 — Technical lesson quality audit

**Audit branch:** `quality/technical-lesson-audit`  
**Baseline:** `main` at `1d603912e3117b8be7ea4ef79e1d3764a6bc66b8`  
**Status:** Sampled technical audit and independent calculation checks added. Not a certification or a substitute for qualified engineering review.

## Scope reviewed

The audit sampled the following core learning resources from the baseline repository:

- `motors-basics.html`
- `three-phase-transformers.html`
- `star-delta-motor-starter.html`
- `electrical-power-energy.html`
- `bearings-guide.html`
- `pumps-compressors-fluid-systems.html`
- `safety-practice.html`

Review criteria: engineering definitions, governing equations, SI units, worked arithmetic, stated assumptions, limits of simplified models, visual explanations, bilingual alignment, assessment coverage and safety boundaries.

## Calculation verification

Independent checks are added in `tests/technical-calculation-audit.mjs` and included in CI. They recalculate representative worked examples rather than trusting the displayed answer:

| Topic | Check | Independently checked result |
|---|---|---:|
| Induction motor | 50 Hz, 4 poles | Synchronous speed = 1,500 rpm |
| Induction motor | 1,440 rpm at 1,500 rpm synchronous speed | Slip = 4% |
| Motor shaft | 7.5 kW at 1,440 rpm | Torque ≈ 49.7 N·m |
| Three-phase motor | 400 V, 12 A, PF 0.85 | Input power ≈ 7.07 kW |
| Three-phase motor | 90% efficiency | Output power ≈ 6.36 kW |
| Three-phase motor | Output 6.36 kW at 1,440 rpm | Torque ≈ 42.2 N·m |
| Transformer | 400 V star line voltage | Phase voltage ≈ 230.9 V |
| Transformer | 100 kVA, 11 kV / 400 V | Line currents ≈ 5.25 A / 144.3 A |
| Star-delta starter | 400 V line voltage in star | Winding phase voltage ≈ 230.9 V |
| Star-delta starter | Ideal one-third comparison from 90 A DOL | Approximate star line current = 30 A |
| Pump | Water, 0.010 m³/s, 20 m head | Hydraulic power = 1.962 kW |
| Pump | 70% overall efficiency | Approximate shaft input = 2.80 kW |

The calculations use the assumptions stated in the lessons: balanced three-phase conditions where applicable, RMS line quantities, ideal transformer ratios where stated, and simplified pump duty estimates.

## Technical observations

### Correction made on this review branch

The motor lesson's balanced three-phase worked example originally rounded its input power, output power and torque to 7.06 kW, 6.35 kW and 42.1 N·m. Recalculation using the lesson's stated 1.732 approximation gives 7.06656 kW, 6.359904 kW and 42.1754 N·m. The lesson now reports 7.07 kW, 6.36 kW and 42.2 N·m, and the automated test asserts these corrected values. This correction is not yet in the Production branch.

### Sound practices observed

- Motor lesson distinguishes synchronous speed from loaded induction-motor rotor speed, explains slip, gives consistent SI units and states the assumptions for its balanced three-phase input-power example.
- Transformer lesson correctly distinguishes phase and line quantities for star and delta connections, warns against applying winding turns ratios directly to line quantities without considering winding connections, and explains the balanced three-phase apparent-power equation.
- Star-delta lesson explains the reduced winding voltage, approximate one-third starting line-current and torque relationships, motor terminal/nameplate suitability and the need for interlocking.
- Electrical power lesson distinguishes DC/resistive power from general sinusoidal single-phase AC real power and introduces energy in kWh.
- Bearing lesson states the basic L10 rating-life relationship and exponents for ball and roller bearings, and correctly describes L10 as statistical rather than guaranteed service life.
- Pump lesson defines flow, head and hydraulic power, shows worked power estimates, explains the pump/system curve intersection and labels affinity-law estimates with important limitations.
- Safety lesson uses a hierarchy of controls and emphasizes isolation, lockout/tagout, verification and qualified supervision.

### Remaining review requirements

1. **Wider coverage:** This is a representative sample, not a line-by-line verification of every lesson among the 99 public sitemap URLs or all 72 linked lesson entries. Extend the same technical review discipline across the remaining curriculum before claiming the entire library is technically audited.
2. **Independent expert review:** Calculations and text checks cannot establish compliance with every applicable IEC/ISO edition, Ethiopian requirements, local installation rules or a specific manufacturer's equipment limits. Have qualified electrical and mechanical engineers review safety-critical material and practical procedures.
3. **Reference governance:** Keep standard editions and manufacturer references current; check that each lesson cites the exact standard scope relevant to the claim and does not imply that a tutorial replaces the official standard.
4. **Bilingual technical parity:** Continue checking that Afaan Oromoo translations preserve technical meaning, units, warnings, assumptions and assessment answers—not merely that Oromo text exists.
5. **Visual verification:** Check every schematic against the adjacent explanation and ensure diagrams are explicitly labelled as conceptual where they are not wiring, fabrication or installation drawings.
6. **Assessment validation:** Continue checking every answer key against the worked theory and add calculation-based automated tests to lessons with interactive calculators.

## Release boundary

This audit report and its calculation test are isolated on the review branch. No files on `main` were changed, no pull request was merged, and no Production deployment or Cloudflare setting was changed. A passing automated check is evidence for the specific assertions tested, not a general engineering approval.


## Level 1 detailed lesson audit — first review pass

**Review scope:** the six detailed Level 1 lessons linked from `level-1-engineering-foundations.html`:

- `engineering-calculus-electromechanical.html`
- `linear-algebra-complex-numbers-engineering.html`
- `numerical-methods-engineering-computation.html`
- `engineering-statistics-measurement-uncertainty.html`
- `engineering-mechanics-materials-foundations.html`
- `thermodynamics-heat-transfer-foundations.html`

### Confirmed corrections on the Step 4 review branch

1. **Electrical-power uncertainty — calculation defect corrected.** For independent inputs (P=VI), (V=24.0\,V\) with (u(V)=0.2\,V\), and (I=2.00\,A\) with (u(I)=0.03\,A\), the propagated relative standard uncertainty is approximately 0.0172, not 0.0163. The absolute standard uncertainty is approximately 0.82 W, not 0.78 W. The lesson answer and automated regression assertion now use the corrected values.
2. **Mechanics exercise — missing boundary conditions corrected.** The Afaan Oromoo beam-reaction question now explicitly states a simply supported 4 m beam, a central 6 kN point load, and neglect of beam self-weight. These assumptions are required for the stated 3 kN vertical reactions.
3. **Level 1 language-status statement corrected.** The overview previously claimed that detailed technical explanations, equations and exercises were only in English. The six detailed lessons actually contain separate English and Afaan Oromoo technical sections; the overview now accurately describes this while retaining the requirement for independent fluent-language and technical-equivalence review.
4. **References added.** Each of the six detailed lessons now includes English and Afaan Oromoo further-reading sections linking to relevant OpenStax, NIST or MIT OpenCourseWare resources. Links were opened and checked during this review.
5. **Automated curriculum gate strengthened.** `tests/curriculum-audit.py` now checks all six detailed Level 1 lessons for separate Oromo sections, bilingual references, external sources, explanatory figures with accessible SVG semantics, and the outdated language-status statement.
6. **Independent calculation regression expanded.** `tests/technical-calculation-audit.mjs` now recalculates representative examples in calculus, phasors, numerical methods, statistics, mechanics and thermodynamics, and asserts the corrected electrical-power uncertainty.

### Calculations independently rechecked in this pass

Representative worked examples and answer-key values were recalculated, including: flow integration to volume; current integration to charge; first-order thermal response; vector components; series-RL reactance, impedance, current and power factor; bisection interval width; trapezoidal energy; sample standard deviation and uncertainty of the mean; propagated DC power uncertainty; simply supported beam reactions; axial stress and elastic extension; shaft torque; sensible heat; steady conduction; convection; ideal-gas volume; and heat-engine efficiency.

No other arithmetic discrepancy was identified in these sampled examples. This is a sampled check, not proof that every equation or every lesson has been verified.

### Visual and bilingual observations

All six detailed Level 1 lessons contain at least one explanatory inline SVG figure with an accessible title/description relationship. The bilingual pages use a separate Afaan Oromoo section, not a simple word-presence marker. However, the use of standard English technical terms and symbols is not itself evidence of poor translation; the remaining acceptance requirement is review by a fluent Afaan Oromoo technical reviewer for accuracy, naturalness and parity of warnings, assumptions and worked solutions.

### Remaining Level 1 acceptance work

- Verify every equation, worked example, answer key and interactive model—not only the representative samples in the automated calculation test.
- Review the six lessons against the EME 14-component subject standard and add any missing learning components.
- Check the actual SVGs and calculators visually at phone, tablet and desktop widths; automated markup checks cannot confirm diagram clarity.
- Independently validate engineering claims and safety statements against appropriate standards and equipment documentation. The cited learning resources are references, not a substitute for applicable IEC/ISO/Ethiopian requirements or manufacturer data.
- Obtain qualified engineering review and fluent Afaan Oromoo review before Level 1 can be accepted.

**Release status:** Level 1 audit remains in progress. These changes are on the Step 4 review branch only. No merge to `main`, Production deployment, Worker change or AI Tutor activation was made.


### Level 1 bilingual worked-example parity — second pass

A paired review of the English and Afaan Oromoo worked examples found one additional consequential translation-parity defect after the first CI run:

- **Statistics, Example B:** the English answer had been corrected to relative uncertainty 0.0172 and absolute uncertainty 0.82 W, but the Afaan Oromoo worked example still contained the superseded values 0.0163 and 0.78 W. The Oromo calculation is now corrected to match the independent propagation calculation.
- **Mechanics, Example A:** the Afaan Oromoo beam example did not state the simply-supported boundary condition and beam-self-weight exclusion that underpin the equal 3 kN reactions. These assumptions are now explicit in the Oromo example as well as the practice question.

The automated technical-calculation test now checks both language sections for the corrected uncertainty values, rejects the old Oromo values, and requires the beam assumptions in the Oromo worked example.

A further paired review compared all visible English and Afaan Oromoo worked-example calculations and practice answer keys in the six Level 1 lessons. This review found the above mismatches; it does not replace full independent translation review or verification of every lesson activity, diagram and calculator.

**Release status:** this second-pass correction changes the Step 4 review branch after the previously successful CI run. A new full CI run and exact-head Cloudflare Preview verification are required before this updated state can be considered verified.


## Level 2 technical audit — first motion and energy sample

**Review scope:** five detailed Level 2 lessons:

- `renewable-energy-systems-grid-integration.html`
- `soft-starters-three-phase-motors.html`
- `servo-drives-precision-motion-control.html`
- `regenerative-braking-energy-recovery.html`
- `variable-frequency-drives-motor-control.html`

### Confirmed calculations and corrections

1. **Solar PV temperature-adjusted estimate:** 20 × 550 W = 11 kW STC; the stated −0.35%/°C coefficient over a 20°C rise gives a 0.93 temperature factor; at 800 W/m², the simplified DC estimate is 8.184 kW; at 98% inverter efficiency, AC output is approximately 8.02 kW. This remains an idealised estimate with the lesson's stated uniform-irradiance, no-shading and maximum-power assumptions.
2. **Soft-starter estimate:** with a 0.60 voltage ratio and approximately constant locked-rotor impedance, the simplified current estimate is 54 A from a 90 A DOL reference and the square-law torque estimate is 36% of reference torque. The lesson correctly warns that actual soft-starter behaviour depends on motor, firing strategy, load and current-limit mode.
3. **Servo sizing:** J=0.012 kg·m², 0 to 1,500 rpm in 0.30 s gives α≈523.6 rad/s² and acceleration-only torque ≈6.28 N·m. The 17-bit encoder gives 131,072 counts/revolution, or an ideal 0.00275° motor-shaft increment; a 10:1 gearbox gives an ideal 0.000275° output increment before backlash, compliance and accuracy limits.
4. **Regenerative braking:** J=0.8 kg·m² at 1,500 rpm gives approximately 9.87 kJ rotational kinetic energy. At 65% recovery, Erec≈6.42 kJ; over 4 s, average recovered power is approximately **1.60 kW**, not 1.61 kW. The Oromo example's rounded power value was corrected. A 1,200 kg vehicle at 20 m/s has 240 kJ kinetic energy; 60% effective recovery gives 144 kJ.
5. **VFD estimate:** a four-pole motor at 35 Hz has 1,050 rpm synchronous speed; the ideal constant V/f reference is 8 V/Hz and 280 V at 35 Hz. Actual loaded shaft speed is below synchronous speed in motoring operation.

### Bilingual parity correction

The servo and regenerative-braking lessons contained extended technical notes and worked checks in a separate Afaan Oromoo-only section, without equivalent English baseline content. English versions of these extended notes, calculations, practice answers and safety guidance have now been added. The regenerative braking average-power rounding has been corrected in the Oromo section and the matching English version.

### Automated verification added

`tests/technical-calculation-audit.mjs` now includes 20 independent Level 2 calculation checks and assertions that the English and Afaan Oromoo sections both contain the same key servo and regenerative-braking values. The test rejects the superseded 1.61 kW Oromo result. These tests are part of the full website CI workflow.

### Remaining Level 2 acceptance work

- Audit the detailed worked examples, practice answers, assumptions and interactive calculators of all other Level 2 lessons, including protection, circuit analysis, transformer and motor resources.
- Check visual quality and responsive behaviour of each SVG, chart, table and interactive model at real phone, tablet and desktop widths.
- Obtain qualified engineering review of motor-drive sizing, power-system protection, grid integration, braking systems, electrical safety and applicable standards.
- Obtain fluent Afaan Oromoo technical review of all extended translations, safety notes and answer explanations.

**Release status:** Level 2 is in progress. The changes are on the Step 4 review branch only; fresh full CI and exact-commit Preview verification are required for the current update. No Production change is authorised.


### Level 2 — power-system protection and circuit-analysis sample

Two further detailed Level 2 lessons were reviewed:

- `electrical-power-systems-protection.html`
- `advanced-electrical-circuit-analysis.html`

Representative worked examples and practice answers were independently recalculated, including three-phase load current, per-unit base conversion, transformer-limited fault MVA/current, capacitor compensation, nodal voltage/current, Thevenin resistance/load voltage, series-RL impedance/current/power factor/real power, RC time constants and step response, balanced star-load current/power, resistor power, parallel resistance and inductive reactance.

**Correction:** the series-RL example used rounded intermediate values that produced 761 W. Recalculation from the displayed circuit values gives (|Z|≈37.24\,Ω), (I≈6.176\,A), (pf≈0.537), and (P≈763\,W). Both English and Afaan Oromoo worked examples have been updated to the consistent result. The regression test rejects the old 761 W result.

The technical-calculation audit now includes 32 additional independent calculation checks for these two lessons, covering the English and Oromo worked-example values and selected practice answers.

**Release status:** these additional corrections and tests are on the Step 4 review branch and require a fresh full CI run and exact-commit Cloudflare Preview verification. They are not yet accepted.


The same RL discrepancy was also present in the interactive calculator's static initial values. Those defaults are now aligned with the live calculation model: (|Z|=37.24\,Ω), (I=6.18\,A), and (P=762.8\,W). Regression assertions cover the worked examples and the visible default outputs so the page does not display contradictory results before the learner moves a slider.


## Level 2 — Renewable Energy Systems and Grid Integration

**Focused review scope:** `renewable-energy-systems-grid-integration.html` only.

### Corrections and improvements on the Step 4 review branch

1. Added explicit bilingual learning outcomes and prerequisite knowledge, covering PV/inverter/grid operation, irradiance and temperature effects, simplified DC/AC output calculations, and grid-protection boundaries.
2. Hardened the interactive PV estimator so browser input validity and explicit bounds are checked: whole-number module count (1–50,000), module rating (1–2,000 W), irradiance (0–1,400 W/m²), cell temperature (−40–100°C), power coefficient (−1–0 %/°C), and inverter efficiency (1–100%). This prevents typed values outside the declared input ranges from silently producing an apparently valid estimate.
3. Improved invalid-input feedback in both languages to state the accepted ranges.
4. Added bilingual explanatory feedback for all five knowledge-check questions so the learner receives the underlying engineering reason, not only a correct-answer letter.
5. Extended `tests/technical-calculation-audit.mjs` to assert the existing independent PV calculation (11 kWp STC; temperature factor 0.93; 8.184 kW DC; 8.02032 kW AC) and the new learning-outcome, range-validation and bilingual explanation safeguards.

### Engineering assumptions and limits retained

The worked estimate remains an explicitly simplified maximum-power estimate at stated irradiance and cell temperature. It assumes uniform conditions and excludes shading, mismatch, wiring and soiling losses; it is not an annual-yield model or equipment-sizing method. The three-phase current calculation is an operating-point estimate only, not a cable, breaker, inverter or grid-interconnection rating. The lesson continues to require approved design, utility approval and qualified professional work for real grid-connected installations.

### Acceptance status

Source changes and regression assertions have been prepared on the Step 4 review branch. The lesson is **not yet accepted**: a fresh CI run on the exact updated head, exact-head Cloudflare Preview verification, visual checks at responsive widths, independent technical review, and fluent Afaan Oromoo technical review remain required. No merge to `main`, Production deployment, Worker activation or AI Tutor activation is authorised.


### Responsive diagram correction and dedicated browser regression

A subsequent phone-readability review found that the original 940-unit-wide SVG was scaled to a width of roughly 300 CSS pixels on a small phone, making its embedded labels too small to read. The wide SVG has been replaced with a semantic five-stage flow diagram: horizontal on wider screens and vertical on narrow screens, with bilingual stage labels and a separate monitoring/control stage. The workflow now runs `tests/renewable-energy-lesson.mjs`, which checks the layout at 360, 390, 768 and 1,280 px, diagram text size and direction, horizontal overflow, estimator boundary rejection and valid recalculation, plus bilingual assessment explanations.

**Current acceptance state:** the previous exact-head run passed for commit `75dbcbf`, but it predates this responsive diagram and dedicated browser-test addition. The updated head must pass a fresh full CI run and exact-head Preview checks before this lesson can be accepted.


### Alignment with the 14-component subject standard

A further completeness review against `subject-learning-standard.html` found that the original six-stage lesson needed more explicit treatment of design and component selection, practical activity, troubleshooting and project-based evaluation. The lesson now adds:

- A preliminary design-basis checklist, an illustrative DC/AC ratio calculation and a component-selection data matrix for modules, inverters, conductors/protection, earthing, surge protection and metering. It deliberately avoids prescribing final equipment ratings without verified site data and manufacturer limits.
- A software-only virtual laboratory with three independently calculated operating cases: 11.00/10.78 kW, 8.184/8.02 kW and 5.907/5.79 kW (DC/AC).
- A troubleshooting exercise that requires evidence review and safe escalation rather than live-equipment intervention.
- A mini-project feasibility assignment with defined deliverables and a 100% assessment rubric.
- Paired English/Afaan Oromoo versions of the new design, lab, troubleshooting and project material.

The technical calculation audit now asserts the design ratio and key virtual-lab values and checks that the new learning components remain present. The dedicated Playwright test also checks bilingual visibility of all four added sections. The full CI run for this updated content is still required.

**External acceptance gates remain:** qualified electrical-engineering review of the grid-interconnection and protection content, fluent Afaan Oromoo technical review, and real-device visual verification. These cannot be certified by automated tests or by this assistant.


### CI assertion correction

The first full run after adding the 14-component learning material reached the technical calculation audit and failed on a case-sensitive test phrase: the lesson correctly used “technical report” in sentence case, while the test expected “Technical report”. The lesson content itself and the dedicated Playwright lesson test had passed. The assertion has been corrected to be case-insensitive, and independent arithmetic assertions now cover the reference and lower-irradiance virtual-lab cases plus the illustrative DC/AC ratio. The browser test also checks all four component groups, three laboratory cases, four troubleshooting scenarios and that project-rubric weights total 100%. A fresh exact-head CI run is required.


### Supervised laboratory boundary and zero-budget access

The virtual lab remains fully usable without equipment. An optional physical extension now applies only if an approved, pre-wired extra-low-voltage PV training rig is already available; the instructor operates it and learners record displayed values. The lesson explicitly prohibits learner wiring changes, opening enclosures, shorting modules or connecting to utility mains. No purchase is required. The dedicated browser test checks that the no-purchase virtual fallback and supervised-only boundary remain present.

**Automated verification baseline:** full website CI run #1255 passed on exact head `c966ed52e5a02d41672ac64826af8a0a1ee25bcd`, including the dedicated renewable-energy browser test, 12 independent calculation checks across seven sampled lessons, all responsive/browser regression scripts, 99 live sitemap URLs returning HTTP 200, and exact-head Preview mobile smoke. The optional physical-lab wording added after that run requires a new exact-head CI/Preview pass before it is considered verified.


### Latest exact-head automated verification — December 27, 2026

- **Commit:** `900cc79607fbad9c721aa5fbad9d9978ff2d23e8`
- **Website CI run #1256:** [successful](https://github.com/eme4317/electromechanical-engineering/actions/runs/52149025472)
- **Exact commit Preview:** https://6c182623.electromechanical-engineering.pages.dev
- Dedicated renewable-energy browser regression passed, including diagram direction and readability at 360/390/768/1,280 px, input-boundary rejection, valid PV recalculation, bilingual assessment feedback, component-selection rows, three virtual-lab cases, four troubleshooting scenarios, project rubric total, and the no-purchase supervised-lab boundary.
- The full workflow passed, including 99 sitemap URLs returning HTTP 200 and mobile smoke against the exact Preview.

**Status distinction:** the source and automated acceptance gates for this lesson passed on the stated commit. The lesson is not certified or production-released: qualified electrical-engineering review, fluent Afaan Oromoo technical review and independent real-device visual review remain external release gates. PR #10 remains draft/open and unmerged; Production, Worker and AI Tutor have not been activated.


## Level 2 — Soft Starters for Three-Phase Induction Motors

**Focused review scope:** `soft-starters-three-phase-motors.html` only.

### Initial defects identified

1. The interactive estimator checked basic positivity but did not enforce the HTML min/max/step constraints, so typed values outside the declared ranges could be accepted.
2. The worked example expressed DOL torque as a percentage of a reference, while the interactive model labelled its input/output in N·m. The two representations were inconsistent.
3. The 920-unit SVG diagram scaled its labels too small on narrow phones and did not clearly depict the bypass contactor as a device in the power path.
4. The lesson lacked explicit learning outcomes/prerequisites, component-selection/design criteria, a practical/virtual lab, troubleshooting exercises, project evaluation and technical references.
5. Quiz feedback returned only the answer letter, not an explanation.

### Changes prepared

- Added input validity and explicit bounds: voltage fraction 20–100%, DOL current 1–2,000 A, and DOL starting torque 1–500% of rated torque. The model now uses consistent percentage units and returns current in amperes and torque as a percentage of rated torque.
- Replaced the wide SVG with a bilingual, five-stage responsive functional diagram and distinct control-unit/bypass-contactors notes. The bypass note states that bypass does not replace short-circuit or overload protection.
- Added bilingual outcomes and prerequisites; a motor/load/starter/protection selection matrix; four-case virtual lab; optional no-purchase supervised extra-low-voltage lab extension; evidence-led troubleshooting; and a mini-project with a 100% rubric.
- Added explanatory bilingual feedback for all five knowledge-check questions.
- Added manufacturer/standards references: ABB Softstarter Handbook and selector, Schneider Electric ATS480 user manual, and IEC 60947-4-2:2020+AMD1:2024.
- Expanded independent calculations across 40%, 60%, 80% and 100% voltage ratios and added a dedicated Playwright browser test covering responsive layout, invalid/valid inputs, bilingual switching, explanations, lab/design/troubleshooting/project completeness and rubric totals.

### Engineering assumptions and limitations

The estimator remains a teaching approximation: current is assumed proportional to the applied voltage fraction and starting torque proportional to its square, under a simplified constant-impedance assumption. Real soft-starter phase-angle control produces non-sinusoidal current and behaviour that depends on the motor equivalent circuit, firing strategy, load torque-speed curve, acceleration, thermal duty and model-specific limits. The model is not a product selector or a commissioning tool. Exact starter sizing, utilization category, short-circuit coordination and protective-device ratings must be taken from the selected manufacturer's current data and applicable standards.

### Acceptance status

Source and automated-test changes are prepared on the Step 4 review branch. A fresh exact-head CI run, exact-head Cloudflare Preview verification and mobile smoke are required before this lesson's automated acceptance can be recorded. Qualified motor-control engineering review, fluent Afaan Oromoo technical review and real Android-device review remain external release gates. No Production changes are authorized.


### Legacy regression alignment

The first workflow run for the soft-starter changes passed the new dedicated soft-starter browser test and all newly added calculations, but exposed three stale expectations in the existing shared motor-starter test: it expected torque in N·m rather than the now-consistent percentage of rated torque, and expected the old generic invalid-input message. The lesson is now aligned to the 100% rated-torque assumption, the assessment heading numbering is corrected, and the legacy regression now checks the consistent percentage output and bounded-input error. A new exact-head full CI run is required.


### Latest exact-head automated verification — soft-starter lesson, December 27, 2026

- **Commit:** `ef7188e9f54495b1876a8e50fba42e0aacb7bef8`
- **Website CI run #1262:** [successful](https://github.com/eme4317/electromechanical-engineering/actions/runs/52150372944)
- **Exact commit Preview:** https://cddc7718.electromechanical-engineering.pages.dev
- Dedicated soft-starter Playwright regression passed: responsive flow diagram at 360/390/768/1,280 px; input min/max/step rejection; correct 50% and 80% voltage estimates; bilingual section visibility and quiz explanations; four component-selection groups; four virtual-lab cases; five troubleshooting scenarios; six project rubric rows totaling 100%; and no-purchase supervised lab boundary.
- Shared motor-starter regression passed, including soft-starter current/torque estimates, bounded-input errors, bilingual result preservation, star-delta current/torque checks and safety/interlock checks.
- Full workflow passed: all syntax/browser/calculation checks, D1 and isolated Worker tests, local-link/ID/sitemap checks, bilingual-depth and eight-level curriculum audits, 99 sitemap URLs HTTP 200, exact-head Preview verification and mobile smoke against that Preview.

**Status distinction:** source and automated acceptance for this lesson passed on the stated commit. Qualified motor-control engineering review, fluent Afaan Oromoo technical review and independent real-device visual review remain external release gates. This does not accept all Level 2 lessons or authorise Production release.


## Level 2 — Servo Drives and Precision Motion Control

**Focused review scope:** `servo-drives-precision-motion-control.html` only.

### Initial defects identified

1. The interactive first-order position model checked only basic positive values, did not enforce declared min/max/step limits, accepted a blank elapsed-time field as zero, displayed English-only validation feedback and retained a stale response curve after invalid input.
2. The 900-unit SVG diagram shrank to unreadable text on narrow phones and the flow labels were not bilingual.
3. The extended technical Afaan Oromoo section had a hidden attribute, risking that it remained invisible after the language toggle.
4. The lesson needed explicit outcomes/prerequisites, a complete component-selection/design matrix, a practical/virtual lab, evidence-led troubleshooting, project-based evaluation and current manufacturer/standards references.
5. The four-question quiz showed only answer letters and did not explain the engineering reasoning.

### Changes prepared

- Replaced the wide SVG with a responsive four-stage functional flow and a separate encoder/resolver feedback callout, with bilingual labels and mobile vertical layout.
- Added browser-validity checks and explicit ranges to the position simulator: command 1–3,600°, time constant 0.05–5 s and elapsed time 0–5 s. Invalid input now gives bilingual guidance and clears the old plotted curve.
- Removed the hidden attribute from the extended Afaan Oromoo notes so the language toggle can reveal them.
- Added bilingual learning outcomes/prerequisites, motor/drive/feedback/mechanics/safety selection criteria, a four-case virtual laboratory, optional no-purchase supervised extra-low-voltage lab extension, five evidence-led troubleshooting cases and a pick-and-place mini-project with a 100% rubric.
- Added explanatory bilingual feedback to the four knowledge-check questions and references to Siemens SINAMICS S210 documentation and IEC 61800-5-2:2016+AMD1:2026.
- Expanded independent calculations for first-order position response/error, acceleration torque, RMS torque, reflected inertia and 17-bit encoder resolution; added a dedicated Playwright browser regression.

### Engineering assumptions and limitations

The interactive position model is first-order and illustrative only. It omits current limits, inertia coupling, friction, backlash, resonance, sampling, nested-loop dynamics and safety functions. It is not a manufacturer servo model or a tuning/commissioning procedure. The worked acceleration torque of 6.28 N·m excludes process load, friction and transmission losses; motor selection must also check peak and RMS torque, speed range, thermal duty, DC-bus/regenerative energy and manufacturer torque-speed limits. Encoder counts per revolution are nominal resolution, not guaranteed machine positioning accuracy. STO is not electrical isolation.

### Acceptance status

Source and automated regression changes are prepared on the Step 4 review branch. A fresh exact-head full CI run, exact-head Cloudflare Preview and mobile smoke are required before automated acceptance can be recorded. Qualified motion-control engineering review, fluent Afaan Oromoo technical review and independent real Android-device visual review remain external release gates. No Production changes are authorized.


### Servo plot readability correction

The interactive response plot's axis labels were also enlarged and the chart capped at a 640 px width so labels remain legible when the SVG scales down on a phone. The dedicated servo browser regression now asserts the chart width cap and larger axis-label size. This final visual correction requires the same fresh exact-head CI and Preview verification as the other servo changes.


### Servo lesson heading-sequence correction

A final structural review found that the references heading was numbered 12 even though the preceding numbered lesson sections end at 10 and no section 11 exists. Both English and Afaan Oromoo references headings are now numbered 11, and the dedicated servo browser regression asserts that both language headings retain the corrected sequence. The latest full exact-head workflow must pass before this correction is accepted.


### Siemens servo reference refresh

The servo lesson's first Siemens operating-instructions link was an older 2019 S210 manual. It now points to Siemens' 04/2024 SINAMICS S210 operating instructions for the SIMOTICS S-1FK2 and S-1FT2 motor families, which match the lesson's cited product family. The dedicated browser regression asserts the updated official manual link. Siemens' documentation portal remains included so learners can check for newer product-specific revisions. The latest exact-head CI/Preview run is required for acceptance.


### Servo regression assertion correction — exact manual link

Website CI #1276 reached the dedicated servo browser test and failed only because the new Siemens manual assertion required exactly one occurrence of the official URL within the references section. The lesson intentionally links the same official PDF in two relevant reference areas, so the count expectation was invalid. The assertion now checks that the exact official Siemens PDF URL exists at least once anywhere in the lesson, rather than enforcing an arbitrary occurrence count. This is a test-only correction; the source manual link itself was already present. Full exact-head CI and Preview verification are required again.


## Level 2 — Regenerative Braking and Energy Recovery

**Focused review scope:** `regenerative-braking-energy-recovery.html`.

### Defects found in the initial lesson review

1. The simulator did not enforce the declared HTML minimum, maximum and step constraints. It accepted out-of-range and step-mismatched values, and blank fields could be interpreted as zero.
2. The extended Afaan Oromoo technical notes had a `hidden` attribute and could remain hidden after the language toggle.
3. The energy-flow diagram and method-comparison table were English-only; several newly added engineering tables also needed bilingual row content.
4. Quiz feedback returned only a correct-answer letter or a generic “Correct” message rather than the engineering explanation.
5. The lesson needed explicit learning outcomes/prerequisites, system-component selection guidance, structured virtual-lab cases, evidence-led troubleshooting and a project rubric.
6. The original SVG labels became too small when scaled to narrow phone widths.

### Changes prepared on the Step 4 review branch

- Added bilingual learning outcomes and prerequisites.
- Corrected simulator validation to enforce the actual input validity rules, including required values, min/max and step constraints. Invalid values now produce bilingual range guidance; valid values recalculate the estimate.
- Added a narrow-screen vertical energy-flow diagram with readable text while retaining the wider SVG for larger screens.
- Removed the hidden-state defect from the extended Afaan Oromoo notes and paired the key diagrams, comparison tables, design matrix, laboratory cases, troubleshooting cases, project criteria and reference descriptions with Oromo content.
- Added a component-selection matrix covering motor/mechanics, regenerative converter/AFE, braking chopper/resistor, common DC bus/storage, independent brakes and protection.
- Added four virtual-lab cases: rotating inertia at 65% recovery, a second inertia/speed point, a vehicle translation example and zero energy acceptance.
- Added five evidence-led troubleshooting scenarios, with explicit instructions not to probe live DC buses, open enclosures, defeat thermal protection or work beneath suspended loads.
- Added a concept mini-project with six assessment criteria totalling 100%; the project requires no purchases or physical wiring.
- Replaced answer-letter-only quiz feedback with explanatory English and Afaan Oromoo reasoning.
- Added authoritative manufacturer references from ABB and Siemens, plus IEC 61800-9-2:2023+AMD1:2025 and IEC 61800-9-1:2026. These IEC references concern energy-efficiency assessment/methodology; they are not presented as braking safety or installation instructions.

### Independent calculation checks

- J=0.8 kg·m² at 1,500 rpm: ω≈157.08 rad/s and Ekin≈9.87 kJ.
- At 65% recovery: Erec≈6.42 kJ; over four seconds the average recovered power is ≈1.60 kW.
- J=1.2 kg·m² at 1,000 rpm: Ekin≈6.58 kJ; at 70% recovery, Erec≈4.61 kJ.
- Vehicle mass 1,200 kg at 20 m/s: Ekin=240 kJ; at 60% recovery, Erec=144 kJ.
- At 0% energy acceptance, recovered electrical energy is zero even though mechanical kinetic energy remains to be managed by an approved braking path.

All efficiency values are illustrative combined assumptions, not product guarantees. These calculations do not size a drive, resistor, battery, braking unit, mechanical brake or grid connection.

### Automated acceptance status

A dedicated Playwright regression, `tests/regenerative-braking-lesson.mjs`, has been added to the full website workflow. It checks simulator input bounds/step handling, independent numerical cases, bilingual visibility and feedback, diagram behaviour at 360/390/768/1,280 px, no horizontal overflow, component/lab/troubleshooting/project coverage, rubric total and reference links.

**Status:** source improvements and the dedicated test are committed on the Step 4 review branch. The new exact-head full CI run, Cloudflare Pages Preview verification and mobile smoke are still required before this lesson's automated acceptance can be recorded. Qualified electrical/motor-drive engineering review, fluent Afaan Oromoo technical review, and independent real Android-device/accessibility review remain external release gates. No production release, merge or Worker activation is authorised.


### Four-quadrant and model-scope clarification

A further technical-content pass adds the torque–speed sign convention using P = Tω, explicitly identifying forward motoring (quadrant I), forward regenerative braking (II), reverse motoring (III) and reverse regenerative braking (IV). A separate bilingual comparison distinguishes regenerative energy return, dynamic/resistor dissipation and mechanical/friction braking. This prevents the lesson from implying that every drive that can brake can return energy to the supply.

The interactive control is explicitly labelled as a **kinetic-energy estimator**, not a time-domain drive simulation. It does not calculate braking torque/current, instantaneous power, stopping time, DC-bus voltage, resistor temperature or mechanical-brake response. The dedicated regression now asserts all four quadrants, the three braking methods and this model boundary.


### Final scope-language consistency review — Regenerative Braking

A final comparison of the visible hero description against the simulator's explicit model boundary found that the hero still claimed the lesson could “simulate a deceleration event”, although the interactive tool estimates only initial rotational kinetic energy and an assumed recoverable fraction. This was misleading. The English and Afaan Oromoo hero descriptions now accurately describe exploring the effects of speed and recovery efficiency on the estimate, without claiming a time-domain deceleration simulation. The dedicated browser regression now rejects the inaccurate wording and asserts that the default 70% recovery input matches the displayed 6.91 kJ result. This is a source/test correction after the previously successful CI run; a new exact-head full CI and Preview verification is required.

The same scope wording was corrected in the simulator's own stage label and heading: “Simulate it / Interactive deceleration energy estimator” is now “Estimate it / Interactive kinetic-energy estimator” in English and Afaan Oromoo. The dedicated browser test asserts that the simulator section does not revert to deceleration-simulation wording. This follow-up is included in the current exact-head CI run.
