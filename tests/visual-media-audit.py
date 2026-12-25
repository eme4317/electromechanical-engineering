#!/usr/bin/env python3
"""Accessibility and content checks for the EME visual media studio."""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "engineering-visual-media-studio.html"
errors = []

class MediaParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.labels_for = set()
        self.label_depth = 0
        self.unlabelled = []
        self.svg_titles = 0
        self.svg_descs = 0
        self.en = 0
        self.om = 0
        self.sections = set()
        self.autoplay = []
        self.has_reduced_motion = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "label":
            self.label_depth += 1
            if attrs.get("for"):
                self.labels_for.add(attrs["for"])
        if tag in ("input", "select", "textarea"):
            control_id = attrs.get("id")
            if not self.label_depth and control_id not in self.labels_for:
                self.unlabelled.append(control_id or tag)
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        if tag == "section" and attrs.get("id"):
            self.sections.add(attrs["id"])
        if tag == "title" and self._in_svg:
            self.svg_titles += 1
        if tag == "desc" and self._in_svg:
            self.svg_descs += 1
        if tag == "svg":
            self._in_svg = True
        if tag in ("video", "audio") and "autoplay" in attrs:
            self.autoplay.append(tag)
        if attrs.get("data-en"):
            self.en += 1
        if attrs.get("data-om"):
            self.om += 1

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.labels_for = set()
        self.label_depth = 0
        self.unlabelled = []
        self.svg_titles = 0
        self.svg_descs = 0
        self.en = 0
        self.om = 0
        self.sections = set()
        self.autoplay = []
        self._in_svg = False

    def handle_endtag(self, tag):
        if tag == "label" and self.label_depth:
            self.label_depth -= 1
        if tag == "svg":
            self._in_svg = False

if not PAGE.exists():
    errors.append("Missing engineering-visual-media-studio.html")
else:
    source = PAGE.read_text(encoding="utf-8")
    parser = MediaParser()
    parser.feed(source)
    for section in ("motor", "transformer", "starter", "pump"):
        if section not in parser.sections:
            errors.append(f"Missing interactive model section: {section}")
    if parser.svg_titles < 4 or parser.svg_descs < 4:
        errors.append("Each technical SVG needs an accessible title and description")
    if parser.unlabelled:
        errors.append("Unlabelled controls: " + ", ".join(parser.unlabelled))
    if parser.en < 25 or parser.om < 25:
        errors.append(f"Insufficient bilingual text markers: EN={parser.en}, OM={parser.om}")
    if "prefers-reduced-motion:reduce" not in re.sub(r"\s+", "", source):
        errors.append("Missing reduced-motion CSS support")
    if "nₛ = 120f / P" not in source or "V₂ / V₁ = N₂ / N₁" not in source or "v = Q / A" not in source:
        errors.append("One or more governing model equations are missing")
    if parser.autoplay:
        errors.append("Media must not autoplay")
    for target in ("motors-basics.html", "three-phase-transformers.html", "star-delta-motor-starter.html",
                   "pumps-compressors-fluid-systems.html", "virtual-engineering-laboratory.html"):
        if target not in source:
            errors.append(f"Missing related lesson link: {target}")
    if "site-footer.js" not in source:
        errors.append("Shared site footer script is missing")

if errors:
    print("Visual media audit failed:")
    for error in errors:
        print(" - " + error)
    sys.exit(1)

print("Visual media audit passed: four labelled interactive SVG models, accessible controls, bilingual text, governing equations, reduced-motion support and related lesson links.")
