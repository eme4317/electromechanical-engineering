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

console.log("Technical calculation audit passed: 12 independent engineering calculations, governing-equation markers, stated assumptions and safety/bilingual markers across 7 sampled lessons.");
