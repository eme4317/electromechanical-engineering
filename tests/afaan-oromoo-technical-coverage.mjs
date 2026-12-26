import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cases = [
  {
    file: "thermodynamics-heat-transfer-foundations.html",
    required: [
      "System, state fi energy", "Seera thermodynamics", "Ideal gas fi heat capacity",
      "Karaa daddarbinsa ho'aa", "Fakkeenya A", "Xiinxala thermal performance motor",
      "Heat exchangers, thermal resistance fi transient model", "Biot number",
      "Motor thermal analysis fi daangaa hojii", "Shaakala pirojektii fi nageenya",
      "Natural convection", "Nageenya"
    ]
  },
  {
    file: "industrial-safety-risk-assessment-permit-to-work.html",
    required: [
      "Hazard adda baasuu", "Hierarchy of controls", "Isolation fi LOTO",
      "Permit-to-work fi handover", "Kaayyoo barnootaa fi adeemsa madaallii balaa",
      "Elimination", "Substitution", "Engineering control", "Administrative control",
      "Stored energy", "Emergency readiness fi mini-project", "Of-qorannoo fi deebii gabaabaa",
      "Confined space", "Lifting", "Work at height", "Hot work"
    ]
  }
];

for (const item of cases) {
  const html = readFileSync(item.file, "utf8");
  const start = html.indexOf('<section class="curriculum-om"');
  const end = html.indexOf("</section>", start);
  assert.ok(start >= 0 && end > start, `${item.file}: dedicated Afaan Oromoo section must exist`);
  const om = html.slice(start, end);
  assert.ok(om.includes('lang="om"'), `${item.file}: Oromo language metadata missing`);
  for (const phrase of item.required) {
    assert.ok(om.toLowerCase().includes(phrase.toLowerCase()), `${item.file}: missing Oromo coverage marker: ${phrase}`);
  }
  const headings = [...om.matchAll(/<h[2-3]\b/gi)].length;
  const paragraphs = [...om.matchAll(/<p\b/gi)].length;
  const lists = [...om.matchAll(/<li\b/gi)].length;
  assert.ok(headings >= 8, `${item.file}: expected at least 8 Oromo topic headings; found ${headings}`);
  assert.ok(paragraphs >= 8, `${item.file}: expected substantive Oromo explanations; found ${paragraphs}`);
  assert.ok(lists >= 12, `${item.file}: expected applied Oromo list content; found ${lists}`);
  console.log(`${item.file}: ${headings} headings, ${paragraphs} paragraphs, ${lists} list items; required technical topics present.`);
}
