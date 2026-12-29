#!/usr/bin/env python3
"""Structural quality gate for the eight-level EME engineering curriculum."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
LEVELS = [
    "level-1-engineering-foundations.html",
    "level-2-advanced-electrical-engineering.html",
    "level-3-advanced-mechanical-engineering.html",
    "level-4-electronics-instrumentation-control.html",
    "level-5-industrial-automation-robotics-embedded.html",
    "level-6-electromechanical-design-simulation.html",
    "level-7-maintenance-reliability.html",
    "level-8-research-professional-practice.html",
]
NAV_ONLY = {
    "index.html", "learning-system.html", "learning-library.html",
    "advanced-electromechanical-roadmap.html", "subject-learning-standard.html",
}
LEVEL1_LESSONS = [
    "engineering-calculus-electromechanical.html",
    "linear-algebra-complex-numbers-engineering.html",
    "numerical-methods-engineering-computation.html",
    "engineering-statistics-measurement-uncertainty.html",
    "engineering-mechanics-materials-foundations.html",
    "thermodynamics-heat-transfer-foundations.html",
]
errors = []

class CurriculumParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.ids = set()
        self.text_parts = []
        self.in_title = False
        self.title = ""
        self.h1_count = 0
        self.in_h1 = False
        self.h1_text = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        if tag == "h1":
            self.h1_count += 1
            self.in_h1 = True
        if tag == "title":
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == "h1":
            self.in_h1 = False
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        self.text_parts.append(data)
        if self.in_title:
            self.title += data
        if self.in_h1:
            self.h1_text += data

def parse_page(path):
    parser = CurriculumParser()
    source = path.read_text(encoding="utf-8")
    parser.feed(source)
    return source, parser, re.sub(r"\s+", " ", " ".join(parser.text_parts)).strip()

hub_path = ROOT / "learning-system.html"
if not hub_path.exists():
    errors.append("Missing learning-system.html")
else:
    hub_source, _, hub_text = parse_page(hub_path)
    for level in LEVELS:
        if level not in hub_source:
            errors.append(f"Learning system does not link to {level}")
    if "Eight connected learning levels" not in hub_text:
        errors.append("Learning system does not clearly describe the eight-level curriculum")

lesson_total = 0
for index, filename in enumerate(LEVELS, start=1):
    path = ROOT / filename
    if not path.exists():
        errors.append(f"Missing curriculum level {index}: {filename}")
        continue
    source, parser, visible = parse_page(path)
    if not parser.title.strip():
        errors.append(f"{filename}: missing page title")
    if parser.h1_count < 1 or not parser.h1_text.strip():
        errors.append(f"{filename}: missing primary lesson heading")
    if len(visible) < 2500:
        errors.append(f"{filename}: curriculum overview is unexpectedly short ({len(visible)} visible characters)")
    if not re.search(r"expected competence|learning outcomes|competencies", visible, re.I):
        errors.append(f"{filename}: no explicit competence or learning-outcome statement")
    if not (re.search(r'class=["\'][^"\']*\bom\b', source, re.I) or "data-om=" in source or "curriculum-om" in source):
        errors.append(f"{filename}: no Afaan Oromoo alternative detected")
    lesson_links = set()
    for href in parser.links:
        if href.startswith(("http://", "https://", "mailto:", "tel:", "#", "//")):
            continue
        target = href.split("#", 1)[0].split("?", 1)[0]
        if target.endswith(".html") and target not in NAV_ONLY and target != filename:
            lesson_links.add(target)
    if len(lesson_links) < 3:
        errors.append(f"{filename}: expected at least three linked detailed lessons; found {len(lesson_links)}")
    lesson_total += len(lesson_links)

# Level 2 must expose its electromagnetic machine-design lesson in both languages.
level2_overview = ROOT / LEVELS[1]
if level2_overview.exists():
    overview_source = level2_overview.read_text(encoding="utf-8")
    level2_om_start = overview_source.find('<section class="curriculum-om"')
    level2_en = overview_source[:level2_om_start] if level2_om_start >= 0 else overview_source
    level2_om = overview_source[level2_om_start:] if level2_om_start >= 0 else ""
    machine_field_lesson = "electromagnetic-field-simulation-machines.html"
    if machine_field_lesson not in level2_en:
        errors.append("Level 2 English machine domain is missing its electromagnetic field simulation lesson link")
    if machine_field_lesson not in level2_om:
        errors.append("Level 2 Afaan Oromoo machine domain is missing its electromagnetic field simulation lesson link")
    if "Advanced extension (Level 6)" not in level2_en:
        errors.append("Level 2 English machine domain must identify the electromagnetic field lesson as an optional Level 6 extension")
    if "Barnoota dabalataa Sadarkaa 6 irraa" not in level2_om:
        errors.append("Level 2 Afaan Oromoo machine domain must identify the electromagnetic field lesson as an optional Level 6 extension")
    if not (ROOT / machine_field_lesson).exists():
        errors.append("Level 2 electromagnetic field simulation lesson file is missing")

# Detailed Level 1 lessons need their own quality gate; overview presence alone
# must not be mistaken for technical completeness or bilingual parity.
for filename in LEVEL1_LESSONS:
    path = ROOT / filename
    if not path.exists():
        errors.append(f"Missing detailed Level 1 lesson: {filename}")
        continue
    source, _, visible = parse_page(path)
    if 'class="curriculum-om"' not in source:
        errors.append(f"{filename}: missing a separate Afaan Oromoo lesson section")
    if source.count('class="references"') < 2:
        errors.append(f"{filename}: missing bilingual references/further-study sections")
    if len(re.findall(r'<a\b[^>]*href="https?://', source, re.I)) < 2:
        errors.append(f"{filename}: fewer than two external learning references")
    if not re.search(r'<figure\b', source, re.I):
        errors.append(f"{filename}: missing an explanatory figure")
    om_start = source.find('class="curriculum-om"')
    om_source = source[om_start:] if om_start >= 0 else ""
    minimum_om_svgs = 2 if filename == "engineering-mechanics-materials-foundations.html" else 1
    if len(re.findall(r'<svg\b[^>]*role=.img.[^>]*aria-labelledby=', om_source, re.I)) < minimum_om_svgs:
        errors.append(f"{filename}: Afaan Oromoo section needs at least {minimum_om_svgs} accessible engineering diagrams")
    if not re.search(r'<figure\b', om_source, re.I):
        errors.append(f"{filename}: Afaan Oromoo section is missing its explanatory figure")

level1_overview = ROOT / LEVELS[0]
if level1_overview.exists():
    overview_source = level1_overview.read_text(encoding="utf-8")
    level1_om_start = overview_source.find('class="curriculum-om"')
    level1_om = overview_source[level1_om_start:] if level1_om_start >= 0 else ""
    level1_en = overview_source[:level1_om_start] if level1_om_start >= 0 else overview_source
    for href in LEVEL1_LESSONS:
        if href not in level1_om:
            errors.append(f"Level 1 overview Oromo section is missing lesson link: {href}")
    if not re.search(r'<svg\b[^>]*role=.img.[^>]*aria-labelledby=', level1_om, re.I):
        errors.append("Level 1 overview Oromo section is missing its accessible knowledge-map diagram")
    def level1_word_count(fragment):
        plain = re.sub(r"<[^>]+>", " ", fragment)
        return len(re.findall(r"[A-Za-z0-9À-ž]+", plain))
    en_words = level1_word_count(level1_en)
    om_words = level1_word_count(level1_om)
    if en_words and om_words / en_words < 0.45:
        errors.append(f"Level 1 overview Oromo content is below 45% of English word volume ({om_words}/{en_words})")
    if "detailed technical explanations, equations and exercises are currently in English" in overview_source:
        errors.append("Level 1 overview contains an outdated statement about Oromo lesson coverage")

    if "detailed technical explanations, equations and exercises are currently in English" in overview_source:
        errors.append("Level 1 overview contains an outdated statement about Oromo lesson coverage")

mechanics_path = ROOT / "engineering-mechanics-materials-foundations.html"
if mechanics_path.exists():
    mechanics_source = mechanics_path.read_text(encoding="utf-8")
    if "simply supported" not in mechanics_source.lower() or "Beam simply supported" not in mechanics_source:
        errors.append("Level 1 mechanics reaction practice does not state its simply-supported beam assumptions")

standard_path = ROOT / "subject-learning-standard.html"
if not standard_path.exists():
    errors.append("Missing subject-learning-standard.html")
else:
    standard_source, _, standard_text = parse_page(standard_path)
    for stage in ("Explain", "Illustrate", "Calculate", "Simulate", "Apply", "Assess"):
        if stage.lower() not in standard_text.lower():
            errors.append(f"Subject standard is missing the {stage} learning stage")
    if "Fourteen components expected in every subject" not in standard_text:
        errors.append("Subject standard does not state the 14-component lesson structure")
    if "Technical report and presentation" not in standard_text:
        errors.append("Subject standard is missing its technical reporting component")


# Level 7 and Level 8 detailed lessons need practical resources, not only text.
level8_hub_path = ROOT / "level-8-research-professional-practice.html"
if level8_hub_path.exists():
    hub_source = level8_hub_path.read_text(encoding="utf-8")
    hub_om_start = hub_source.find('class="curriculum-om"')
    hub_om = hub_source[hub_om_start:] if hub_om_start >= 0 else ""
    for required in ("Ragaa, naamusa fi reproducibility", "Sadarkaa dandeettii injinariingii ja'a",
                     "Galmee pirojektii barbaachisu", "Meeshaalee qorannoo bilisaa",
                     "Guddina oomishaa fi kalaqa", "professional licence"):
        if required.lower() not in hub_om.lower():
            errors.append(f"Level 8 hub Oromo section is missing: {required}")
    if "guutummaatti hiikamuu isaanii" in hub_om:
        errors.append("Level 8 hub still displays an incomplete-translation disclaimer")
    if not re.search(r'<svg\b[^>]*role=.img.[^>]*aria-labelledby=', hub_om, re.I):
        errors.append("Level 8 hub Oromo section is missing its accessible research-cycle diagram")

level7_hub_path = ROOT / "level-7-maintenance-reliability.html"
if level7_hub_path.exists():
    hub_source = level7_hub_path.read_text(encoding="utf-8")
    hub_om_start = hub_source.find('class="curriculum-om"')
    hub_om = hub_source[hub_om_start:] if hub_om_start >= 0 else ""
    hub_en = hub_source[:hub_om_start] if hub_om_start >= 0 else hub_source
    for href in ("industrial-maintenance-engineering-work-management.html",
                 "reliability-engineering-fmea-root-cause-analysis.html",
                 "industrial-condition-monitoring-predictive-maintenance.html",
                 "industrial-asset-management-lifecycle-engineering.html",
                 "industrial-safety-risk-assessment-permit-to-work.html"):
        if href not in hub_om:
            errors.append(f"Level 7 hub Oromo section is missing lesson link: {href}")
    for required in ("Equation ijoo fi hiika isaanii", "Ragaa kufaatii irraa gara hojii to'atameetti",
                     "Portfolio suphaa fi reliability", "Meeshaalee bilisaa fi dandeettii eegamu",
                     "Daangaa nageenyaa"):
        if required.lower() not in hub_om.lower():
            errors.append(f"Level 7 hub Oromo section is missing: {required}")
    if "guutummaatti hiikamuu isaanii" in hub_om:
        errors.append("Level 7 hub still displays an incomplete-translation disclaimer")
    def word_count(fragment):
        plain = re.sub(r"<[^>]+>", " ", fragment)
        return len(re.findall(r"[A-Za-z0-9À-ž]+", plain))
    en_words = word_count(hub_en)
    om_words = word_count(hub_om)
    if en_words and om_words / en_words < 0.45:
        errors.append(f"Level 7 hub Oromo translation depth is below 45% ({om_words}/{en_words} words)")
    if not re.search(r'<svg\b[^>]*role=.img.[^>]*aria-labelledby=', hub_om, re.I):
        errors.append("Level 7 hub Oromo section is missing its accessible maintenance-cycle diagram")

LEVEL7_LESSONS = [
    "industrial-maintenance-engineering-work-management.html",
    "reliability-engineering-fmea-root-cause-analysis.html",
    "industrial-condition-monitoring-predictive-maintenance.html",
    "industrial-asset-management-lifecycle-engineering.html",
    "industrial-safety-risk-assessment-permit-to-work.html",
]
LEVEL8_LESSONS = [
    "level-8-research-professional-practice.html",
    "engineering-research-methodology-experimental-design.html",
    "engineering-innovation-product-development.html",
    "professional-engineering-practice-ethics-standards.html",
    "advanced-electromechanical-research-capstone.html",
]
CALCULATOR_LESSONS = set(LEVEL7_LESSONS + [
    "engineering-research-methodology-experimental-design.html",
    "engineering-innovation-product-development.html",
    "advanced-electromechanical-research-capstone.html",
])
for filename in LEVEL7_LESSONS + LEVEL8_LESSONS:
    path = ROOT / filename
    if not path.exists():
        errors.append(f"Missing Level 7/8 detailed lesson: {filename}")
        continue
    source, _, visible = parse_page(path)
    if 'class="curriculum-om"' not in source:
        errors.append(f"{filename}: missing separate Afaan Oromoo lesson content")
    if len(re.findall(r'<a\b[^>]*href="https?://', source, re.I)) < 2:
        errors.append(f"{filename}: needs at least two external technical learning references")
    if not re.search(r"laboratory|laaboraatorii|practical|studio|capstone", visible, re.I):
        errors.append(f"{filename}: missing a practical laboratory, studio or capstone activity")
    if filename in CALCULATOR_LESSONS:
        if source.count("data-calculator=") != 2:
            errors.append(f"{filename}: expected English and Afaan Oromoo interactive calculators")
        if "curriculum-tools.js" not in source:
            errors.append(f"{filename}: shared calculator script is not loaded")

for filename in LEVEL8_LESSONS:
    path = ROOT / filename
    if path.exists():
        source = path.read_text(encoding="utf-8")
        om_start = source.find('class="curriculum-om"')
        om_source = source[om_start:] if om_start >= 0 else ""
        if not re.search(r'<svg\b[^>]*role=.img.[^>]*aria-labelledby=', om_source, re.I):
            errors.append(f"{filename}: Afaan Oromoo section is missing its accessible learning diagram")
        if not re.search(r'<title\b', om_source, re.I) or not re.search(r'<desc\b', om_source, re.I):
            errors.append(f"{filename}: Afaan Oromoo diagram needs both an SVG title and description")

for filename, required_asset in (
    ("industrial-condition-monitoring-predictive-maintenance.html", "images/maintenance-condition-monitoring.svg"),
    ("engineering-research-methodology-experimental-design.html", '<svg viewBox="0 0 960 260"'),
):
    path = ROOT / filename
    if path.exists() and required_asset not in path.read_text(encoding="utf-8"):
        errors.append(f"{filename}: missing expected accessible learning graphic")



for filename in (
    "industrial-maintenance-engineering-work-management.html",
    "reliability-engineering-fmea-root-cause-analysis.html",
    "industrial-asset-management-lifecycle-engineering.html",
    "industrial-safety-risk-assessment-permit-to-work.html",
):
    path = ROOT / filename
    if path.exists():
        source = path.read_text(encoding="utf-8")
        if not re.search(r'<svg\b[^>]*role=.img.[^>]*aria-labelledby=', source, re.I):
            errors.append(f"{filename}: missing an accessible labelled engineering diagram")
        if not re.search(r'<title\b', source, re.I) or not re.search(r'<desc\b', source, re.I):
            errors.append(f"{filename}: diagram needs both an SVG title and description")
        om_start = source.find('class="curriculum-om"')
        om_source = source[om_start:] if om_start >= 0 else ""
        if not re.search(r'<svg\b[^>]*role=.img.[^>]*aria-labelledby=', om_source, re.I):
            errors.append(f"{filename}: Afaan Oromoo section is missing its accessible diagram")
        if not re.search(r'<title\b', om_source, re.I) or not re.search(r'<desc\b', om_source, re.I):
            errors.append(f"{filename}: Afaan Oromoo diagram needs both an SVG title and description")

level7_visual_minimums = {
    "industrial-maintenance-engineering-work-management.html": 1,
    "reliability-engineering-fmea-root-cause-analysis.html": 3,
    "industrial-asset-management-lifecycle-engineering.html": 2,
    "industrial-safety-risk-assessment-permit-to-work.html": 1,
}
for filename, minimum in level7_visual_minimums.items():
    path = ROOT / filename
    if path.exists():
        source = path.read_text(encoding="utf-8")
        om_start = source.find('class="curriculum-om"')
        om_source = source[om_start:] if om_start >= 0 else ""
        if len(re.findall(r'<svg\b[^>]*role=.img.[^>]*aria-labelledby=', om_source, re.I)) < minimum:
            errors.append(f"{filename}: Afaan Oromoo needs at least {minimum} accessible learning diagrams")

condition_path = ROOT / "industrial-condition-monitoring-predictive-maintenance.html"
if condition_path.exists():
    condition_source = condition_path.read_text(encoding="utf-8")
    om_start = condition_source.find('class="curriculum-om"')
    condition_om = condition_source[om_start:] if om_start >= 0 else ""
    if "images/maintenance-condition-monitoring-om.svg" not in condition_om or not re.search(r'<img[^>]+alt=', condition_om, re.I):
        errors.append("Condition-monitoring lesson: Oromo localized graphic needs descriptive alt text")

safety_path = ROOT / "industrial-safety-risk-assessment-permit-to-work.html"
if safety_path.exists():
    safety_source = safety_path.read_text(encoding="utf-8")
    om_start = safety_source.find('class="curriculum-om"')
    safety_om = safety_source[om_start:] if om_start >= 0 else ""
    if "prove–test–prove" not in safety_source:
        errors.append("Safety lesson: electrical isolation must explain the prove-test-prove check")
    if "prove–test–prove" not in safety_om or "lock dhuunfaa isaa" not in safety_om:
        errors.append("Safety lesson Oromo section: missing prove-test-prove or personal-lock ownership guidance")
    for standard in ("1910/1910.333", "1910/1910.334"):
        if standard not in safety_source or standard not in safety_om:
            errors.append(f"Safety lesson: missing electrical safety reference {standard}")

reliability_path = ROOT / "reliability-engineering-fmea-root-cause-analysis.html"
if reliability_path.exists():
    reliability_source = reliability_path.read_text(encoding="utf-8")
    om_start = reliability_source.find('class="curriculum-om"')
    reliability_om = reliability_source[om_start:] if om_start >= 0 else ""
    for required in ("Weibull", "Series fi parallel system reliability", "Pirojektii xiqqaa"):
        if required.lower() not in reliability_om.lower():
            errors.append(f"Reliability lesson Oromo section is missing: {required}")

ethics_path = ROOT / "professional-engineering-practice-ethics-standards.html"
if ethics_path.exists():
    ethics_source = ethics_path.read_text(encoding="utf-8")
    if ethics_source.count("data-ethics-lab") != 2:
        errors.append("Professional practice lesson must provide English and Afaan Oromoo ethical decision labs")
    if "curriculum-tools.js" not in ethics_source or "data-ethics-check" not in ethics_source:
        errors.append("Professional practice lesson is missing its interactive ethics decision tool")
    if "https://www.ieee.org/about/corporate/governance/p7-8.html" not in ethics_source:
        errors.append("Professional practice lesson must link to the official IEEE Code of Ethics")
    ethics_om_start = ethics_source.find('class="curriculum-om"')
    ethics_om = ethics_source[ethics_om_start:] if ethics_om_start >= 0 else ""
    if "Review a fictional commissioning report" in ethics_om or "Professional portfolio prototype" in ethics_om:
        errors.append("Professional practice Oromo section still contains untranslated English case-study text")

    if "ISO 9001:2026" not in ethics_source or "https://www.iso.org/standard/9001" not in ethics_source:
        errors.append("Professional practice lesson must link to the current ISO 9001:2026 edition")
    if "https://www.iso.org/standard/62085.html" in ethics_source:
        errors.append("Professional practice lesson still links to withdrawn ISO 9001:2015")

if errors:
    print("EME curriculum audit failed:")
    for error in errors:
        print(" - " + error)
    sys.exit(1)

print(f"EME curriculum audit passed: all {len(LEVELS)} levels have substantial bilingual overviews, explicit competence outcomes and {lesson_total} linked lesson entries.")
print("The six-stage learning cycle and 14-component subject standard are present.")
