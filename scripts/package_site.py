#!/usr/bin/env python3
"""Package the website, every site in it, into a zip archive ready to upload to any static host.

    python3 scripts/package_site.py                 writes dist/wizard-site.zip
    python3 scripts/package_site.py out/site.zip    writes it there instead

Before packaging it rebuilds each site's pages.json and the ?v= versions in its index.html, so
the archive matches the files on disk (uncommitted changes included). The archive is laid out
like the repository, so unzip it into the web root. Source material (pdfs/, images/, text/,
scripts/) is left out.
"""
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "dist" / "wizard-site.zip"
TOP = ["index.html", ".nojekyll"]                   # the front page sends visitors on to ego/
SITE_FILES = {".html", ".js", ".json", ".ico"}          # in a site's own folder: page, settings, icon
SITE_FOLDERS = {"content": {".md"}, "img": {".webp", ".png"}}


def site_files():
    files = [ROOT / name for name in TOP] + sorted((ROOT / "shared").iterdir())   # the code every site uses
    for site in sorted(p.parent for p in ROOT.glob("*/site.js")):
        files += sorted(f for f in site.iterdir() if f.is_file() and f.suffix in SITE_FILES)
        for folder, kinds in SITE_FOLDERS.items():
            files += sorted(f for f in (site / folder).rglob("*") if f.is_file() and f.suffix.lower() in kinds)
    missing = [str(f.relative_to(ROOT)) for f in files if not f.is_file()]
    if missing:
        sys.exit(f"missing: {', '.join(missing)}")
    return files


def package(out):
    for script in ("make_manifest.py", "stamp_assets.py"):
        subprocess.run([sys.executable, str(ROOT / "scripts" / script)], check=True, cwd=ROOT,
                       stdout=subprocess.DEVNULL)
    files = site_files()
    out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in files:
            # Images are already compressed: store them as they are.
            kind = zipfile.ZIP_STORED if f.suffix.lower() in {".webp", ".png", ".ico"} else zipfile.ZIP_DEFLATED
            z.write(f, f.relative_to(ROOT).as_posix(), compress_type=kind)
    size = sum(f.stat().st_size for f in files)
    print(f"{out.relative_to(ROOT) if out.is_relative_to(ROOT) else out}: {len(files)} files, "
          f"{size / 1e6:.1f} MB unpacked, {out.stat().st_size / 1e6:.1f} MB zipped")


if __name__ == "__main__":
    package(Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else DEFAULT_OUT)
