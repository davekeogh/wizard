#!/usr/bin/env python3
"""Add a version to the CSS and JS links in each site's index.html so browsers load new code at once.

GitHub Pages lets browsers reuse files for 10 minutes, so after a push a visitor can get
the new index.html with the old app.js. This rewrites each local link, e.g.
    <script src="../shared/app.js">  ->  <script src="../shared/app.js?v=3f9a1c2e">
where the version is a fingerprint of the file's contents: it changes only when the file does.

Runs automatically before every commit, after make_manifest.py (.git/hooks/pre-commit, set up
by "python3 scripts/stamp_assets.py --install"). Run it by hand any time:
python3 scripts/stamp_assets.py
"""
import hashlib
import re
import stat
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINK = re.compile(r'(<(?:link|script)\b[^>]*\b(?:href|src)=")([^"?#:]+\.(?:css|js))(?:\?v=[0-9a-f]*)?(")')
HOOK = """#!/bin/sh
# Bring each site's pages.json and the ?v= versions in its index.html up to date, in this commit too.
python3 scripts/make_manifest.py --quiet && python3 scripts/stamp_assets.py --quiet &&
git add -u -- '*/pages.json' '*/index.html'
"""


def stamp(page, quiet=False):
    html = page.read_text(encoding="utf-8")

    def version(m):
        f = page.parent / m.group(2)   # links are relative to the page
        if not f.is_file():
            return m.group(0)
        v = hashlib.sha256(f.read_bytes()).hexdigest()[:8]
        return f"{m.group(1)}{m.group(2)}?v={v}{m.group(3)}"

    new = LINK.sub(version, html)
    if new != html:
        page.write_text(new, encoding="utf-8")
    if not quiet:
        for m in LINK.finditer(new):
            print(" ", m.group(2) + m.group(0)[m.end(2) - m.start(0):m.end(0) - m.start(0) - 1])
        print(page.relative_to(ROOT), "updated" if new != html else "already up to date")


def install():
    hook = ROOT / ".git" / "hooks" / "pre-commit"
    hook.write_text(HOOK, encoding="utf-8")
    hook.chmod(hook.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    print(f"installed {hook.relative_to(ROOT)}")


if __name__ == "__main__":
    if "--install" in sys.argv:
        install()
    for site in sorted(p.parent for p in ROOT.glob("*/site.js")):
        stamp(site / "index.html", quiet="--quiet" in sys.argv)
