#!/usr/bin/env python3
"""Write pages.json: which column (ego) and letters pages each issue has.

The site reads it to know which page images and text files exist, instead of
asking the server for page 1, 2, 3... until one is missing. Run it again
whenever you add or remove a page image in img/ or a text file in text/.

Usage: python make_manifest.py            (run from the project folder)

Output, per issue number:
  {"27": {"ego": [{"k": 1, "img": true, "txt": true}], "letters": []}, ...}
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
NAME = re.compile(r"^wizard-(\d{3})-(ego|letters)-(\d+)$")

pages = {}
for folder, ext, key in ((ROOT / "img", ".webp", "img"), (ROOT / "text", ".txt", "txt")):
    for f in folder.glob(f"wizard-*{ext}"):
        m = NAME.match(f.name[: -len(ext)])       # skips .review.txt and cover images
        if not m:
            continue
        issue, kind, k = str(int(m.group(1))), m.group(2), int(m.group(3))
        entry = pages.setdefault(issue, {"ego": {}, "letters": {}})[kind].setdefault(k, {"k": k, "img": False, "txt": False})
        entry[key] = True

out = {issue: {kind: [kinds[kind][k] for k in sorted(kinds[kind])] for kind in ("ego", "letters")}
       for issue, kinds in sorted(pages.items(), key=lambda kv: int(kv[0]))}
lines = [f' "{issue}": {json.dumps(v, separators=(",", ":"))}' for issue, v in out.items()]   # one issue per line
(ROOT / "pages.json").write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf-8")
total = sum(len(v["ego"]) + len(v["letters"]) for v in out.values())
print(f"pages.json: {len(out)} issues, {total} pages")
