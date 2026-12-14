#!/usr/bin/env python3
"""Write pages.json: each issue's page images, and which of its Markdown files exist.

The site reads it to know what to load, instead of asking the server for page 1, 2, 3...
until one is missing. Run it again whenever you add or remove a page image in img/
or an issue's Markdown file in content/.

  img/wizard-027-ego-1.webp, img/wizard-027-letters-2.webp ...   the page scans
  content/wizard-027-ego.md, content/wizard-027-letters.md      the column and letters text
  content/wizard-049-later.md                                   letters printed after the run

(text/ holds the raw OCR for history; the site doesn't read it, so it isn't listed.)

Usage: python scripts/make_manifest.py           (run from the project folder)

Output, per issue number:
  {"27": {"ego": [1], "letters": [1, 2], "text": ["ego", "letters"]}, ...}
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = re.compile(r"^wizard-(\d{3})-(ego|letters)-(\d+)\.webp$")
TEXT = re.compile(r"^wizard-(\d{3})-(ego|letters|later)\.md$")

issues = {}
def issue(n):
    return issues.setdefault(int(n), {"ego": set(), "letters": set(), "text": set()})

for f in (ROOT / "img").glob("wizard-*.webp"):
    m = PAGE.match(f.name)                     # skips covers
    if m:
        issue(m.group(1))[m.group(2)].add(int(m.group(3)))
for f in (ROOT / "content").glob("wizard-*.md"):
    m = TEXT.match(f.name)
    if m:
        issue(m.group(1))["text"].add(m.group(2))

lines = [f' "{n}": ' + json.dumps({"ego": sorted(v["ego"]), "letters": sorted(v["letters"]),
                                    "text": [k for k in ("ego", "letters", "later") if k in v["text"]]}, separators=(",", ":"))
         for n, v in sorted(issues.items())]   # one issue per line
(ROOT / "pages.json").write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf-8")
pages = sum(len(v["ego"]) + len(v["letters"]) for v in issues.values())
texts = sum(len(v["text"]) for v in issues.values())
print(f"pages.json: {len(issues)} issues, {pages} page images, {texts} Markdown files")
