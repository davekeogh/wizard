#!/usr/bin/env python3
"""Write each site's pages.json: which cover, page images and Markdown files each issue has.

The site reads it to know what to load, instead of asking the server for files that may not
exist. The pre-commit hook runs this, so every commit has it up to date; run it by hand after
adding or removing a file to see the change before you commit.

  img/wizard-027-cover.webp           the cover (the grid also uses -cover-sm.webp)
  img/wizard-027-cover-spread.webp    a gatefold cover's full spread
  img/wizard-027-ego-1.webp ...       page scans: wizard-NNN-<kind>-<page>.webp
  img/wizard-030-ego-fig-1.webp ...   pictures cut from them: wizard-NNN-<kind>-fig-<n>.webp
  content/wizard-027-ego.md ...       the text: wizard-NNN-<kind>.md

Usage: python3 scripts/make_manifest.py [--quiet] [site ...]
       (no sites: every folder with a site.js in it)

Output, per issue number:
  {"27": {"cover":true,"ego":[1],"letters":[1,2],"text":["ego","letters"]}, ...}
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COVER = re.compile(r"^wizard-(\d{3})-cover(-spread)?\.webp$")
PAGE = re.compile(r"^wizard-(\d{3})-([a-z]+(?:-fig)?)-(\d+)\.webp$")   # kind "ego" or "ego-fig"
TEXT = re.compile(r"^wizard-(\d{3})-([a-z]+)\.md$")


def manifest(site, quiet=False):
    issues = {}
    def issue(n):
        return issues.setdefault(int(n), {"pages": {}, "text": set()})
    for f in (site / "img").glob("wizard-*.webp"):
        if m := COVER.match(f.name):
            issue(m.group(1))["spread" if m.group(2) else "cover"] = True
        elif m := PAGE.match(f.name):
            issue(m.group(1))["pages"].setdefault(m.group(2), set()).add(int(m.group(3)))
    for f in (site / "content").glob("wizard-*.md"):
        if m := TEXT.match(f.name):
            issue(m.group(1))["text"].add(m.group(2))

    def entry(v):
        e = {k: True for k in ("cover", "spread") if v.get(k)}
        e.update({kind: sorted(pages) for kind, pages in sorted(v["pages"].items())})
        if v["text"]:
            e["text"] = sorted(v["text"])
        return json.dumps(e, separators=(",", ":"))

    lines = [f' "{n}": {entry(v)}' for n, v in sorted(issues.items())]   # one issue per line
    (site / "pages.json").write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf-8")
    if not quiet:
        def count(figs):
            return sum(len(p) for v in issues.values() for kind, p in v["pages"].items() if kind.endswith("-fig") == figs)
        texts = sum(len(v["text"]) for v in issues.values())
        print(f"{site.name}/pages.json: {len(issues)} issues, {count(False)} page images, {count(True)} pictures, {texts} Markdown files")


if __name__ == "__main__":
    names = [a for a in sys.argv[1:] if not a.startswith("-")]
    sites = [ROOT / n for n in names] or sorted(p.parent for p in ROOT.glob("*/site.js"))
    for site in sites:
        manifest(site, quiet="--quiet" in sys.argv)
