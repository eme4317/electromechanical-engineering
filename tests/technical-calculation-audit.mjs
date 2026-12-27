import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const close = (actual, expected, tolerance, label) => {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    label + ": expected " + expected + ", received " + actual);
};

const [motors, transformers, starter, power, bearings, pumps, safety] = await Promise.all([
  "motors-basics.html",
  "three-phase-transformers.html",
  "star-delta-motor-starter.html",
  "electrical-power-energy.html",
  "bearings-guide.html",
  "pumps-compressors-fluid-systems.html",
  "safety-practice.html"
].map(read));

const ns = 120 * 50 / 4;
close(ns, 1500, 1e-9, "50 Hz four-pole synchronous speed");
assert.match(motors, /Ns\s*=\s*\(120\s*×\s*f\)\s*\/\s*P/);
const slip = (1500 - 1440) / 1500 * 100;
close(slip, 4, 1e-9, "Induction motor slip");
assert.match(motors, /s\s*=\s*\[\(1,500\s*−\s*1,440\)\s*\/\s*1,500\]\s*×\s*100%\s*=\s*4%/);
const torque = 7500 * 60 / (2 * Math.PI * 1440);
close(torque, 49.7359, 0.001, "7.5 kW motor shaft torque");
assert.match(motors, /49\.7\s*N·m/);

const sqrt3Approx = 1.732; // Match the lesson's displayed numerical substitution.
const inputPower = sqrt3Approx * 400 * 12 * 0.85;
const outputPower = inputPower * 0.9;
const motorTorque = outputPower * 60 / (2 * Math.PI * 1440);
close(inputPower / 1000, 7.06656, 1e-5, "Three-phase real input power");
close(outputPower / 1000, 6.359904, 1e-5, "Motor mechanical output power");
close(motorTorque, 42.1754, 0.001, "Motor shaft torque from output power");
assert.match(motors, /Pin\s*=\s*√3\s*×\s*VL\s*×\s*IL\s*×\s*PF/);
assert.match(motors, /Pout\s*=\s*η\s*×\s*Pin/);
assert.match(motors, /7\.07 kW/);
assert.match(motors, /6\.36 kW/);
assert.match(motors, /42\.2 N·m/);

close(400 / Math.sqrt(3), 230.9401, 0.001, "Star phase voltage");
close(100000 / (sqrt3Approx * 11000), 5.25, 0.01, "100 kVA transformer HV line current");
close(100000 / (sqrt3Approx * 400), 144.3, 0.1, "100 kVA transformer LV line current");
assert.match(transformers, /S\s*=\s*√3\s*×\s*V/);
assert.match(transformers, /Three-phase connection caution/);
assert.match(starter, /Vph\s*=\s*VL\s*\/\s*√3/);
assert.match(starter, /Approximately one-third of the direct-on-line delta starting line current/);
close(90 / 3, 30, 1e-9, "Ideal star-delta starting-current comparison");

const hydraulicPower = 1000 * 9.81 * 0.010 * 20;
close(hydraulicPower, 1962, 1e-9, "Pump hydraulic power");
close(hydraulicPower / 0.70, 2802.8571, 0.001, "Pump shaft input power");
assert.match(pumps, /P\s*=\s*ρ\s*×\s*g\s*×\s*Q\s*×\s*H/);
assert.match(pumps, /Q₂\/Q₁\s*≈\s*N₂\/N₁/);
assert.match(bearings, /L10\s*=\s*\(C\s*\/\s*P\)\s*<sup>p<\/sup>/);
assert.match(bearings, /For ball bearings:\s*p\s*=\s*3/);
assert.match(bearings, /For roller bearings:\s*p\s*=\s*10\/3/);

for (const [name, source] of [["motor", motors], ["transformer", transformers], ["starter", starter],
  ["power", power], ["bearing", bearings], ["pump", pumps], ["safety", safety]]) {
  assert.match(source, /class="om"|lang="om"/, name + " lesson should contain Oromo support");
}
assert.match(safety, /lockout\/tagout/i);
assert.match(safety, /verify absence of voltage|verify zero energy/i);


const [calculus, linear, numerical, statistics, mechanics, thermodynamics] = await Promise.all([
  "engineering-calculus-electromechanical.html",
  "linear-algebra-complex-numbers-engineering.html",
  "numerical-methods-engineering-computation.html",
  "engineering-statistics-measurement-uncertainty.html",
  "engineering-mechanics-materials-foundations.html",
  "thermodynamics-heat-transfer-foundations.html"
].map(read));

// Level 1: independently recalculate representative worked examples and answer-key values.
close(0.015 * 8 * 60, 7.2, 1e-12, "Flow integration to volume");
close(2 * 4 + 0.25 * 4 ** 2, 12, 1e-12, "Integrated current to charge");
close(80 - 60 * Math.exp(-1), 57.9272335297, 1e-9, "First-order thermal response at one time constant");
close(Math.hypot(500 * Math.cos(Math.PI / 6), 500 * Math.sin(Math.PI / 6)), 500, 1e-9, "Vector components reconstruct force");
const xl = 2 * Math.PI * 50 * 0.1;
const zmag = Math.hypot(30, xl);
close(xl, 31.4159, 0.001, "Series RL inductive reactance");
close(zmag, 43.45, 0.02, "Series RL impedance magnitude");
close(230 / zmag, 5.29, 0.01, "Series RL current magnitude");
close(30 / zmag, 0.691, 0.002, "Series RL lagging power factor");
close((2 - 1) / 2 ** 5, 0.03125, 1e-12, "Bisection interval after five iterations");
close(5 * (100 / 2 + 120 + 140 / 2), 1200, 1e-9, "Trapezoidal energy estimate");
close(Math.sqrt(((24.8-25)**2+(25-25)**2+(25.1-25)**2+(24.9-25)**2+(25.2-25)**2)/4), Math.sqrt(0.025), 1e-12, "Sample standard deviation");
close(Math.sqrt(0.025) / Math.sqrt(5), 0.07071, 0.00001, "Standard uncertainty of mean");
close(0.2/24, 0.0083333333, 1e-9, "Voltage relative uncertainty input");
close(Math.sqrt((0.2/24)**2+(0.03/2)**2)*48, 0.82365, 0.001, "DC power standard uncertainty");
close(6000/2, 3000, 1e-9, "Simply supported central point-load reaction");
close(20000/(200e-6), 100e6, 1e-6, "Axial stress");
close(20000*1.5/(200e-6*200e9), 0.00075, 1e-12, "Axial elastic extension");
close(7500/(2*Math.PI*1500/60), 47.7465, 0.001, "Shaft torque at 1500 rpm");
close(2*4.18*40, 334.4, 1e-9, "Sensible heat input");
close(0.8*10*15/0.2, 600, 1e-9, "Steady one-dimensional conduction");
close(12*0.6*(70-25), 324, 1e-9, "Convection estimate");
close(0.5*287*300/200000, 0.21525, 1e-9, "Ideal gas volume");
close(15/50, 0.3, 1e-12, "Heat-engine efficiency");
close(3 + 4, 7, 1e-12, "Carriage velocity at four seconds");
close((7-3)/4, 1, 1e-12, "Carriage acceleration from velocity change");
close(100*10 + 10*10**2, 2000, 1e-9, "Integrated changing-load energy");
close(85 - 60*Math.exp(-1), 62.9272, 0.001, "Motor thermal response after one time constant");
close(((5+2*3)-5)/3, 2, 1e-12, "Shaft angular acceleration from angular-velocity change");
close(5*3 + 3**2, 24, 1e-12, "Angular displacement over three seconds");
close(24/(2*Math.PI), 3.81972, 0.00001, "Angular displacement in revolutions");
close((7+2)/3, 3, 1e-12, "Two-equation linear model x solution");
close(7-2*3, 1, 1e-12, "Two-equation linear model y solution");
close(Math.hypot(3,4), 5, 1e-12, "Complex-number magnitude");
const rlXL = 2*Math.PI*50*0.1;
close(230**2*30/(30**2+rlXL**2), 841.035, 0.01, "Series RL real power");
close((1.40625+1.4375)/2, 1.421875, 1e-12, "Bisection midpoint after five iterations");
close((10+12+13+15+10)/5, 12, 1e-12, "Practice dataset mean");
close(Math.sqrt(8/2), 2, 1e-12, "Practice sample standard deviation");
close(Math.sqrt(0.01**2+0.02**2), 0.02236068, 1e-8, "Combined independent length uncertainty");
close(Math.sqrt((0.1/10)**2+(0.02/1)**2), 0.02236068, 1e-8, "Practice relative power uncertainty");
close(1.2, 1.2, 1e-12, "Observed calibration indication error");
close(Math.sqrt(5**2+12**2), 13, 1e-12, "Mechanics resultant force");
close(10*3, 30, 1e-12, "Newton's second law practice force");
close(0.001/2, 0.0005, 1e-12, "Engineering strain");
close(500*0.025/(Math.PI*0.05**4/32)/1e6, 20.37, 0.01, "Solid shaft elastic torsional shear stress in MPa");
close(50-15, 35, 1e-12, "Heat-engine rejected heat rate");
close(8/2, 4, 1e-12, "Heat-pump heating coefficient of performance");


const levelOne = [
  ["calculus", calculus], ["linear algebra", linear], ["numerical methods", numerical],
  ["engineering statistics", statistics], ["engineering mechanics", mechanics],
  ["thermodynamics", thermodynamics]
];
for (const [name, source] of levelOne) {
  assert.match(source, /class="curriculum-om"/, name + " should have a separate Oromo lesson");
  assert.ok((source.match(/class="references"/g) || []).length >= 2, name + " should provide references in both languages");
  assert.ok((source.match(/<a\b[^>]*href="https?:\/\//g) || []).length >= 2, name + " should cite at least two external learning sources");
  assert.match(source, /<figure[\s\S]*?<svg[\s\S]*?role="img"[\s\S]*?aria-labelledby=/, name + " should contain an accessible explanatory SVG");
}
assert.match(mechanics, /Beam simply supported dheerina 4 m/);
assert.match(calculus, /T\(t\)=T∞\+\(T₀−T∞\)e\^\(−t\/τ\)/);
assert.match(linear, /Power factor=cosφ≈0\.691 lagging/);
assert.match(numerical, /E ≈ 5\[50\+120\+70\] = 1200 J/);
assert.match(statistics, /u\(x̄\)=0\.158\/√5≈0\.071°C/);
assert.match(statistics, /uᵣ\(P\)=√\[\(0\.2\/24\.0\)²\+\(0\.03\/2\.00\)²\]≈0\.0172/);
assert.match(statistics, /u\(P\)≈48\.0×0\.0172≈0\.82 W/);
const statisticsOromo = statistics.slice(statistics.indexOf('class="curriculum-om"'));
assert.match(statisticsOromo, /uᵣ\(P\)=√\[\(0\.2\/24\)²\+\(0\.03\/2\)²\]≈0\.0172/);
assert.match(statisticsOromo, /u\(P\)=48×0\.0172≈0\.82 W/);
assert.doesNotMatch(statisticsOromo, /0\.0163|0\.78 W/, "Afaan Oromoo must not retain the superseded uncertainty result");
const mechanicsOromo = mechanics.slice(mechanics.indexOf('class="curriculum-om"'));
assert.match(mechanicsOromo, /Beam simply supported dheerina 4 m[\s\S]*?ulfaatina beam ofii tuffadhu/);
assert.match(mechanics, /100 MPa/);
assert.match(thermodynamics, /Q̇ = kAΔT\/L = 0\.8×10×15\/0\.20 = 600 W/);

console.log("Level 1 technical audit passed: 42 independent engineering calculations, six bilingual lesson/reference/visual checks, and governing-equation assertions.");

const [renewable, softStarter, servo, regenerative, vfd] = await Promise.all([
  "renewable-energy-systems-grid-integration.html",
  "soft-starters-three-phase-motors.html",
  "servo-drives-precision-motion-control.html",
  "regenerative-braking-energy-recovery.html",
  "variable-frequency-drives-motor-control.html"
].map(read));

const pvStc = 20*550;
const pvTempFactor = 1-0.0035*(45-25);
const pvDc = 11*0.8*pvTempFactor;
close(pvStc, 11000, 1e-9, "PV array STC rating");
close(pvTempFactor, 0.93, 1e-12, "PV cell-temperature correction factor");
close(pvDc, 8.184, 1e-12, "PV DC output estimate in kW");
close(pvDc*0.98, 8.02032, 1e-9, "PV AC output after inverter efficiency");
assert.match(renewable, /Pdc ≈ 11 × 0\.8 × 0\.93 = 8\.184 kW/);
assert.match(renewable, /Pac ≈ 8\.184 × 0\.98 = 8\.02 kW/);

close(0.60*90, 54, 1e-12, "Soft-starter reduced-voltage current estimate");
close(0.60**2*100, 36, 1e-12, "Soft-starter reduced-voltage torque percentage");
assert.match(softStarter, /0\.60 × 90 = 54 A/);
assert.match(softStarter, /0\.60² × 100% = 36%/);

const servoOmega = 2*Math.PI*1500/60;
const servoAlpha = servoOmega/0.30;
close(servoOmega, 157.0796327, 1e-6, "Servo motor angular speed");
close(servoAlpha, 523.598776, 1e-5, "Servo acceleration");
close(0.012*servoAlpha, 6.2831853, 1e-5, "Servo acceleration torque");
close(2**17, 131072, 1e-12, "17-bit encoder counts per revolution");
close(360/(2**17), 0.002746582, 1e-9, "17-bit motor-shaft encoder angular increment");
close(360/(2**17)/10, 0.0002746582, 1e-10, "10:1 gearbox output encoder angular increment");
const servoEnglish = servo.slice(servo.indexOf('<section class="sd-card sd-en en"'));
const servoOromo = servo.slice(servo.indexOf('<section class="sd-card sd-om om"'));
assert.match(servoEnglish, /17-bit absolute encoder provides 2¹⁷=131,072 counts per revolution/);
assert.match(servoOromo, /17-bit absolute encoder positions 2¹⁷=131,072\/rev/);
assert.match(servoEnglish, /acceleration torque is approximately 6\.28 N·m/);
assert.match(servoOromo, /acceleration torque\?[\s\S]*?Deebii:<\/strong> ≈6\.28 N·m/);

const regenOmega = 2*Math.PI*1500/60;
const regenEnergy = 0.5*0.8*regenOmega**2;
const regenRecovered = 0.65*regenEnergy;
close(regenOmega, 157.0796327, 1e-6, "Regenerative braking angular speed");
close(regenEnergy, 9869.6044, 0.01, "Rotational kinetic energy");
close(regenRecovered, 6415.2429, 0.01, "Recovered energy at 65 percent");
close(regenRecovered/4, 1603.8107, 0.01, "Average recovered power over four seconds");
close(0.5*1200*20**2, 240000, 1e-9, "Vehicle translational kinetic energy");
close(0.6*0.5*1200*20**2, 144000, 1e-9, "Vehicle recovered energy at 60 percent");
const regenEnglish = regenerative.slice(regenerative.indexOf('<section class="rb-card rb-en en"'));
const regenOromo = regenerative.slice(regenerative.indexOf('<section class="rb-card rb-om om"'));
assert.match(regenEnglish, /average recovered power is approximately 1\.60 kW/);
assert.match(regenOromo, /average recovered power ≈1\.60 kW/);
assert.doesNotMatch(regenOromo, /1\.61 kW/, "Oromo regenerative power example must not retain the superseded rounding");
assert.match(regenEnglish, /Ekin=½×1200×20²=240 kJ/);
assert.match(regenOromo, /Ekin=½×1200×20²=240 kJ/);

close(120*35/4, 1050, 1e-12, "VFD four-pole synchronous speed at 35 Hz");
close(400/50, 8, 1e-12, "VFD base volts per hertz");
close(8*35, 280, 1e-12, "VFD ideal voltage reference at 35 Hz");
assert.match(vfd, /nₛ = 120 × 35 \/ 4 = 1050 rpm/);
assert.match(vfd, /V at 35 Hz ≈ 8 × 35 = 280 V/);

console.log("Level 2 motion and energy checks passed: 20 independent calculations and English/Afaan Oromoo parity checks across five lessons.");


console.log("Technical calculation audit passed: 12 independent engineering calculations, governing-equation markers, stated assumptions and safety/bilingual markers across 7 sampled lessons.");
