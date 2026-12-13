#!/usr/bin/env python3
"""Add a version to the CSS and JS links in index.html so browsers load new code at once.

GitHub Pages lets browsers reuse files for 10 minutes, so after a push a visitor can get
the new index.html with the old app.js. This rewrites each local link, e.g.
    <script src="app.js">  ->  <script src="app.js?v=3f9a1c2e">
where the version is a fingerprint of the file's contents: it changes only when the file does.

Runs automatically before every commit (.git/hooks/pre-commit, set up by
"python3 scripts/stamp_assets.py --install"). Run it by hand any time: python3 scripts/stamp_assets.py
"""
import hashlib
import re
import stat
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "index.html"
LINK = re.compile(r'(<(?:link|script)\b[^>]*\b(?:href|src)=")([^"?#:]+\.(?:css|js))(?:\?v=[0-9a-f]*)?(")')
HOOK = """#!/bin/sh
# Keep the ?v= versions in index.html in step with style.css and the JS files.
python3 scripts/stamp_assets.py --quiet && git add index.html
"""


def stamp(quiet=False):
    html = PAGE.read_text(encoding="utf-8")

    def version(m):
        f = ROOT / m.group(2)
        if not f.is_file():
            return m.group(0)
        v = hashlib.sha256(f.read_bytes()).hexdigest()[:8]
        return f"{m.group(1)}{m.group(2)}?v={v}{m.group(3)}"

    new = LINK.sub(version, html)
    if new != html:
        PAGE.write_text(new, encoding="utf-8")
    if not quiet:
        for m in LINK.finditer(new):
            print(m.group(2) + m.group(0)[m.end(2) - m.start(0):m.end(0) - m.start(0) - 1])
        print("index.html", "updated" if new != html else "already up to date")


def install():
    hook = ROOT / ".git" / "hooks" / "pre-commit"
    hook.write_text(HOOK, encoding="utf-8")
    hook.chmod(hook.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    print(f"installed {hook.relative_to(ROOT)}")


if __name__ == "__main__":
    if "--install" in sys.argv:
        install()
    stamp(quiet="--quiet" in sys.argv)
