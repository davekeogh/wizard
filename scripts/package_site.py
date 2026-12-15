#!/usr/bin/env python3
"""Package the files the website needs into a zip archive, ready to upload to any static host.

    python3 scripts/package_site.py                 writes dist/wizard-site.zip
    python3 scripts/package_site.py out/site.zip    writes it there instead

Before packaging it rebuilds pages.json and the ?v= versions in index.html, so the archive
matches the files on disk (uncommitted changes included). The site's files sit at the top of
the archive: unzip it into the web root. Source material (pdfs/, images/, text/, scripts/)
is left out.
"""
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "dist" / "wizard-site.zip"

# What the site loads: the page, its code and styles, the manifest, and these folders.
FILES = ["index.html", "app.js", "style.css", "pages.json", "favicon.ico", ".nojekyll"]
FOLDERS = {"js": {".js"}, "content": {".md"}, "img": {".webp", ".png"}}


def site_files():
    missing = [name for name in FILES if not (ROOT / name).is_file()]
    if missing:
        sys.exit(f"missing: {', '.join(missing)}")
    files = [ROOT / name for name in FILES]
    for folder, kinds in FOLDERS.items():
        files += sorted(f for f in (ROOT / folder).rglob("*") if f.is_file() and f.suffix.lower() in kinds)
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
