#!/usr/bin/env python3
"""Report approximate Oromo-to-English text coverage for EME public HTML pages."""
from html.parser import HTMLParser
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
VOID = {"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}

class TextAudit(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.skip = 0
        self.en = []
        self.om = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("script", "style"):
            self.skip += 1
        classes = set((attrs.get("class") or "").lower().split())
        inherited = self.stack[-1][1] if self.stack else False
        is_om = inherited or any(name == "om" or name.startswith("om-") or name.endswith("-om") for name in classes)
        if attrs.get("data-en"):
            self.en.append(attrs["data-en"])
        if attrs.get("data-om"):
            self.om.append(attrs["data-om"])
        if tag not in VOID:
            self.stack.append((tag, is_om))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack)-1, -1, -1):
            current, _ = self.stack[index]
            if current == tag:
                del self.stack[index:]
                break
        if tag in ("script", "style") and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        if self.skip:
            return
        is_om = self.stack[-1][1] if self.stack else False
        (self.om if is_om else self.en).append(data)

def words(parts):
    return len(re.findall(r"[\wÀ-ỹ’'-]+", " ".join(parts), flags=re.UNICODE))

rows = []
no_text = []
excluded_dirs = {"drafts", "node_modules", ".git"}
for path in sorted(ROOT.rglob("*.html")):
    if excluded_dirs & set(path.relative_to(ROOT).parts):
        continue
    if path.name == "google43b089bf03086202.html":
        continue
    parser = TextAudit()
    try:
        parser.feed(path.read_text(encoding="utf-8"))
    except Exception:
        continue
    en, om = words(parser.en), words(parser.om)
    if om:
        rows.append((om / max(en, 1), om, en, path.relative_to(ROOT).as_posix()))
    else:
        no_text.append(path.relative_to(ROOT).as_posix())

rows.sort()
short = [row for row in rows if row[0] < 0.25]
print(f"Approximate translation-depth report: {len(rows)} pages contain extractable Oromo text.")
print(f"{len(no_text)} pages have no extractable Oromo text.")
for path in no_text:
    print(f"  NO OROMO TEXT · {path}")
print(f"{len(short)} pages have Oromo text below 25% of their English text volume (review candidates, not automatic failures).")
for ratio, om, en, path in short[:20]:
    print(f"  {ratio:.0%} · {om} Oromo words / {en} English words · {path}")
