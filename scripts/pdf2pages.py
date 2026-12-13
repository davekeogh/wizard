#!/usr/bin/env python3
"""
Render every page of every PDF in a folder to PNGs with pdftoppm,
one output folder per issue, several PDFs at a time.

Requires pdftoppm (part of Poppler; pdfinfo from the same package is used
for page counts if present):
  macOS:   brew install poppler
  Ubuntu:  sudo apt install poppler-utils
  Windows: install Poppler and add its bin folder to PATH

Page size: scanned PDFs store each page as images, and their page sizes vary a
lot (some Wizard scans are only 1.3 inches wide, so a fixed 300 dpi gives a
useless 400 px image). By default each page is rendered at twice the width of
the largest image stored on it, kept between --min-width and --max-width
pixels. Pages with no images are rendered at --dpi. Use --fixed-dpi to render
every page at --dpi instead.

Needs pdfimages and pdfinfo (also part of Poppler) for the per-page sizing;
without them it falls back to --dpi.

Usage:
  python scripts/pdf2pages.py path/to/pdf-folder path/to/output
  python scripts/pdf2pages.py pdfs out --jobs 6 --first 27 --last 53 --pages

Output:
  out/wizard-027/p001.png, p002.png, ...
PDFs whose names contain a 3-digit issue number (e.g. "Wizard Magazine 027.pdf")
are named wizard-NNN; any other PDF gets a folder named after its file. When two
PDFs share an issue number (an alternate scan), the second gets wizard-NNN-2.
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
    m = re.search(r"(?<!\d)(\d{3})(?!\d)", pdf.stem)   # exactly 3 digits, not part of a longer number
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


def page_widths(pdf: Path, total: int):
    """Width of each page in points, from pdfinfo. {page: points}"""
    out = subprocess.run(["pdfinfo", "-f", "1", "-l", str(total), str(pdf)],
                         capture_output=True, text=True, timeout=300).stdout
    return {int(m.group(1)): float(m.group(2))
            for m in re.finditer(r"^Page\s+(\d+) size:\s+([\d.]+) x", out, re.M)}


def image_widths(pdf: Path):
    """Pixel width of the largest image stored on each page, from pdfimages. {page: px}"""
    out = subprocess.run(["pdfimages", "-list", str(pdf)],
                         capture_output=True, text=True, timeout=300).stdout
    widths = {}
    for line in out.splitlines()[2:]:
        f = line.split()
        if len(f) > 4 and f[0].isdigit() and f[3].isdigit():
            widths[int(f[0])] = max(widths.get(int(f[0]), 0), int(f[3]))
    return widths


def plan(pdf: Path, total, args):
    """Split the PDF into runs of pages that share a dpi: [(first, last, dpi)]."""
    if args.fixed_dpi or not total or not (shutil.which("pdfinfo") and shutil.which("pdfimages")):
        return [(None, None, args.dpi)]
    pts, imgs = page_widths(pdf, total), image_widths(pdf)
    runs = []
    for page in range(1, total + 1):
        inches = pts.get(page, 0) / 72
        if not inches:
            dpi = args.dpi
        else:
            want = 2 * imgs[page] if imgs.get(page) else inches * args.dpi
            dpi = round(min(args.max_width, max(args.min_width, want)) / inches)
        # keep pages in one pdftoppm call while their dpi is within 5% of each other
        if runs and runs[-1][1] == page - 1 and abs(dpi - runs[-1][2]) <= runs[-1][2] * 0.05:
            runs[-1][1] = page
        else:
            runs.append([page, page, dpi])
    return [tuple(r) for r in runs]


def render(pdf: Path, dest: Path, args, label: str):
    """Render one PDF. Returns a result dict."""
    t0 = time.monotonic()
    total = page_count(pdf)
    log(f"{label} START  {pdf.name}  ({human(pdf.stat().st_size)}, "
        f"{total if total is not None else '?'} pages) -> {dest}/")
    dest.mkdir(parents=True, exist_ok=True)
    runs = plan(pdf, total, args)
    dpis = sorted({r[2] for r in runs})
    log(f"{label}   {dest.name}: {dpis[0]}{f'-{dpis[-1]}' if len(dpis) > 1 else ''} dpi"
        f"{'' if len(runs) == 1 else f' in {len(runs)} runs'}")

    errors, done, returncode = [], 0, 0
    step = max(1, (total or 100) // 10)  # without --pages, report roughly every 10%
    for first, last, dpi in runs:
        cmd = ["pdftoppm", "-progress", "-png", "-r", str(dpi)]
        if first is not None:
            cmd += ["-f", str(first), "-l", str(last)]
        # -progress makes pdftoppm print "page lastpage filename" to stderr after each page.
        proc = subprocess.Popen(cmd + [str(pdf), str(dest / "p")],
                                stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
        for line in proc.stderr:
            parts = line.split()
            if len(parts) >= 3 and parts[0].isdigit() and parts[1].isdigit():
                done += 1
                tot = total or int(parts[1])
                if args.pages or done % step == 0 or done == tot:
                    log(f"{label}   {dest.name}: page {done}/{tot} ({done * 100 // tot}%)")
            elif line.strip():
                errors.append(line.strip())
        proc.wait()
        returncode = returncode or proc.returncode

    # Normalise p-1.png / p-001.png -> p001.png so they sort correctly everywhere.
    pages = sorted(dest.glob("p-*.png"), key=lambda p: int(re.search(r"-(\d+)$", p.stem).group(1)))
    for page in pages:
        num = int(re.search(r"-(\d+)$", page.stem).group(1))
        page.replace(dest / f"p{num:03d}.png")

    rendered = sorted(dest.glob("p[0-9][0-9][0-9]*.png"))
    size = sum(p.stat().st_size for p in rendered)
    secs = time.monotonic() - t0
    ok = returncode == 0
    if ok:
        rate = f" ({len(rendered) / secs:.1f} pages/s)" if secs > 0 else ""
        log(f"{label} DONE   {dest.name}: {len(rendered)} pages, {human(size)}, {secs:.1f}s{rate}")
    else:
        log(f"{label} FAILED {dest.name}: exit code {returncode}")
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
    ap.add_argument("--dpi", type=int, default=300,
                    help="resolution for pages with no stored images, or every page with --fixed-dpi (default 300)")
    ap.add_argument("--fixed-dpi", action="store_true", help="render every page at --dpi, ignoring the scan resolution")
    ap.add_argument("--min-width", type=int, default=1600, help="smallest page width in pixels (default 1600)")
    ap.add_argument("--max-width", type=int, default=3200, help="largest page width in pixels (default 3200)")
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

    todo, skipped, used = [], [], set()
    for pdf in pdfs:
        name, n = folder_name(pdf)
        base, k = name, 1
        while name in used:              # a second scan of the same issue
            k += 1
            name = f"{base}-{k}"
        used.add(name)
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
    how = f"at {args.dpi} dpi" if args.fixed_dpi else f"at {args.min_width}-{args.max_width} px wide"
    log(f"Rendering {len(todo)} PDFs {how}, {jobs} at a time -> {args.out_dir}/")
    if not shutil.which("pdfinfo"):
        log("(pdfinfo not found, so page totals are shown only once rendering starts)")

    results = []
    width = len(str(len(todo)))
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        futures = {pool.submit(render, pdf, dest, args, f"[{i:>{width}}/{len(todo)}]"): dest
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
