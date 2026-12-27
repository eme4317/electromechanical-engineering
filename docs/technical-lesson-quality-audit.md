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
