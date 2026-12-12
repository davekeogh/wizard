#!/usr/bin/env python3
"""
Render every page of every PDF in a folder to PNGs with pdftoppm,
one output folder per issue, several PDFs at a time.

Requires pdftoppm (part of Poppler; pdfinfo from the same package is used
for page counts if present):
  macOS:   brew install poppler
  Ubuntu:  sudo apt install poppler-utils
  Windows: install Poppler and add its bin folder to PATH

Usage:
  python pdf_to_pages.py path/to/pdf-folder path/to/output
  python pdf_to_pages.py pdfs out --jobs 6 --dpi 200 --first 27 --last 53 --pages

Output:
  out/wizard-027/p001.png, p002.png, ...
PDFs whose names contain a 3-digit issue number (e.g. "Wizard Magazine 027.pdf")
are named wizard-NNN; any other PDF gets a folder named after its file.
The output folder is created if it doesn't exist.
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

print_lock = threading.Lock()
START = time.monotonic()


def log(msg):
    stamp = time.monotonic() - START
    with print_lock:
        print(f"[{int(stamp // 60):02d}:{stamp % 60:05.2f}] {msg}", flush=True)


def human(nbytes):
    for unit in ("B", "KB", "MB", "GB"):
        if nbytes < 1024 or unit == "GB":
            return f"{nbytes:.1f} {unit}" if unit != "B" else f"{nbytes} B"
        nbytes /= 1024


def folder_name(pdf: Path):
    m = re.search(r"(\d{3})", pdf.stem)
    return (f"wizard-{m.group(1)}", int(m.group(1))) if m else (pdf.stem, None)


def page_count(pdf: Path):
    if not shutil.which("pdfinfo"):
        return None
    try:
        out = subprocess.run(["pdfinfo", str(pdf)], capture_output=True, text=True, timeout=60).stdout
        m = re.search(r"^Pages:\s+(\d+)", out, re.M)
        return int(m.group(1)) if m else None
    except Exception:
        return None


def render(pdf: Path, dest: Path, dpi: int, show_pages: bool, label: str):
    """Render one PDF. Returns a result dict."""
    t0 = time.monotonic()
    total = page_count(pdf)
    log(f"{label} START  {pdf.name}  ({human(pdf.stat().st_size)}, "
        f"{total if total is not None else '?'} pages) -> {dest}/")
    dest.mkdir(parents=True, exist_ok=True)

    # -progress makes pdftoppm print "page total filename" to stderr after each page.
    proc = subprocess.Popen(
        ["pdftoppm", "-progress", "-png", "-r", str(dpi), str(pdf), str(dest / "p")],
        stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True,
    )
    errors = []
    step = max(1, (total or 100) // 10)  # without --pages, report roughly every 10%
    for line in proc.stderr:
        parts = line.split()
        if len(parts) >= 3 and parts[0].isdigit() and parts[1].isdigit():
            page, tot = int(parts[0]), int(parts[1])
            if show_pages or page % step == 0 or page == tot:
                log(f"{label}   {dest.name}: page {page}/{tot} ({page * 100 // tot}%)")
        elif line.strip():
            errors.append(line.strip())
    proc.wait()

    # Normalise p-1.png / p-001.png -> p001.png so they sort correctly everywhere.
    pages = sorted(dest.glob("p-*.png"), key=lambda p: int(re.search(r"-(\d+)$", p.stem).group(1)))
    for page in pages:
        num = int(re.search(r"-(\d+)$", page.stem).group(1))
        page.replace(dest / f"p{num:03d}.png")

    rendered = sorted(dest.glob("p[0-9][0-9][0-9]*.png"))
    size = sum(p.stat().st_size for p in rendered)
    secs = time.monotonic() - t0
    ok = proc.returncode == 0
    if ok:
        rate = f" ({len(rendered) / secs:.1f} pages/s)" if secs > 0 else ""
        log(f"{label} DONE   {dest.name}: {len(rendered)} pages, {human(size)}, {secs:.1f}s{rate}")
    else:
        log(f"{label} FAILED {dest.name}: exit code {proc.returncode}")
    for e in errors[:5]:
        log(f"{label}   pdftoppm: {e}")
    if len(errors) > 5:
        log(f"{label}   ... {len(errors) - 5} more messages")
    return {"name": dest.name, "ok": ok, "pages": len(rendered), "expected": total,
            "bytes": size, "secs": secs}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pdf_dir", type=Path)
    ap.add_argument("out_dir", type=Path)
    ap.add_argument("--dpi", type=int, default=300, help="resolution (300 is good for OCR; default 300)")
    ap.add_argument("--jobs", "-j", type=int, default=max(1, (os.cpu_count() or 2) // 2),
                    help="PDFs to render at once (default: half your CPU cores)")
    ap.add_argument("--first", type=int, help="lowest issue number to process")
    ap.add_argument("--last", type=int, help="highest issue number to process")
    ap.add_argument("--pages", action="store_true", help="log every page, not just every 10%%")
    ap.add_argument("--overwrite", action="store_true", help="re-render folders that already have pages")
    args = ap.parse_args()

    if not shutil.which("pdftoppm"):
        sys.exit("pdftoppm not found. Install Poppler (see the top of this script).")
    if not args.pdf_dir.is_dir():
        sys.exit(f"PDF folder not found: {args.pdf_dir}")

    pdfs = sorted(p for p in args.pdf_dir.iterdir() if p.suffix.lower() == ".pdf")
    if not pdfs:
        sys.exit(f"No PDFs found in {args.pdf_dir}")

    todo, skipped = [], []
    for pdf in pdfs:
        name, n = folder_name(pdf)
        ranged = args.first is not None or args.last is not None
        if n is None and ranged:
            continue  # no issue number in the name, so it can't be in the requested range
        if n is not None and ((args.first is not None and n < args.first) or
                              (args.last is not None and n > args.last)):
            continue
        dest = args.out_dir / name
        if dest.exists() and any(dest.glob("p*.png")) and not args.overwrite:
            skipped.append(name)
            continue
        if args.overwrite and dest.exists():
            for old in dest.glob("p*.png"):
                old.unlink()
        todo.append((pdf, dest))

    log(f"Found {len(pdfs)} PDFs in {args.pdf_dir}")
    if skipped:
        log(f"Skipping {len(skipped)} already rendered (use --overwrite to redo): {', '.join(skipped)}")
    if not todo:
        log("Nothing to do.")
        return
    jobs = max(1, min(args.jobs, len(todo)))
    log(f"Rendering {len(todo)} PDFs at {args.dpi} dpi, {jobs} at a time -> {args.out_dir}/")
    if not shutil.which("pdfinfo"):
        log("(pdfinfo not found, so page totals are shown only once rendering starts)")

    results = []
    width = len(str(len(todo)))
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        futures = {pool.submit(render, pdf, dest, args.dpi, args.pages, f"[{i:>{width}}/{len(todo)}]"): dest
                   for i, (pdf, dest) in enumerate(todo, 1)}
        for fut in as_completed(futures):
            try:
                results.append(fut.result())
            except Exception as e:
                name = futures[fut].name
                log(f"ERROR  {name}: {e}")
                results.append({"name": name, "ok": False, "pages": 0, "expected": None, "bytes": 0, "secs": 0})
            done = len(results)
            log(f"Progress: {done}/{len(todo)} PDFs finished")

    # Summary
    results.sort(key=lambda r: r["name"])
    total_pages = sum(r["pages"] for r in results)
    total_bytes = sum(r["bytes"] for r in results)
    elapsed = time.monotonic() - START
    print()
    print(f"{'Issue':<24}{'Pages':>7}{'Size':>11}{'Time':>9}  Status")
    print("-" * 62)
    for r in results:
        if not r["ok"]:
            status = "FAILED"
        elif r["expected"] is not None and r["pages"] != r["expected"]:
            status = f"CHECK: expected {r['expected']} pages"
        else:
            status = "ok"
        print(f"{r['name']:<24}{r['pages']:>7}{human(r['bytes']):>11}{r['secs']:>8.1f}s  {status}")
    print("-" * 62)
    failed = [r for r in results if not r["ok"]]
    print(f"{'Total':<24}{total_pages:>7}{human(total_bytes):>11}{elapsed:>8.1f}s  "
          f"{len(results) - len(failed)} ok, {len(failed)} failed, {len(skipped)} skipped")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
