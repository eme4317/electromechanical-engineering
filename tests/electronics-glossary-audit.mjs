import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync("electronics-engineering-learning-path.html", "utf8");
const start = html.indexOf('id="electronics-glossary"');
const end = html.indexOf('data-en="Assessment and evidence of competence"', start);
assert.ok(start >= 0 && end > start, "Bilingual electronics glossary section must exist before assessment");

const glossary = html.slice(start, end);
const english = [...glossary.matchAll(/data-en="([^"]*)"/g)];
const oromo = [...glossary.matchAll(/data-om="([^"]*)"/g)];
assert.ok(english.length >= 20, `Expected at least 20 English glossary labels/explanations; found ${english.length}`);
assert.equal(english.length, oromo.length, "Every glossary English label/explanation must have an Afaan Oromoo counterpart");
assert.ok(english.every(([, value]) => value.trim().length > 0), "English glossary entries must not be empty");
assert.ok(oromo.every(([, value]) => value.trim().length > 0), "Afaan Oromoo glossary entries must not be empty");

for (const term of ["Voltage (V)", "Current (A)", "Resistance (Ω)", "Power (W)", "Signal conditioning", "Calibration", "Accuracy", "Precision", "Measurement uncertainty", "Feedback", "Setpoint", "Actuator"]) {
  assert.ok(glossary.includes(`<strong>${term}:</strong>`), `Missing glossary term: ${term}`);
}
assert.ok(html.includes('src="site-language.js"'), "The page must load the shared bilingual language controller");
console.log(`Bilingual electronics glossary checks passed: ${english.length} paired English/Afaan Oromoo entries, 12 core terms and shared language controller.`);
