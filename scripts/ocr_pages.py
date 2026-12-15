#!/usr/bin/env python3
"""
OCR scanned E.G.O. column pages into clean, reflowed text ready for hand editing.

What it does beyond running Tesseract:
  * cleans up the scan first (evens out tinted backgrounds, upscales small images)
  * finds the big drop cap, reads it on its own, and masks it so it doesn't wreck
    the first lines (Tesseract usually drops "As" or "The" there)
  * sorts text into title / body / other (masthead, "EVERYONE'S GOT OPINIONS" footer,
    disclaimer, page number, bio, captions) so only the column itself ends up in the .txt
  * puts the columns in reading order and rebuilds paragraphs (indents, short last lines,
    paragraphs that continue across a column break)
  * removes line-break hyphens (keeping real compounds such as adult-themed when pyspellchecker
    is installed), drops stray artwork noise, fixes "|" for "I", straightens quote marks, drops the
    end-of-article logo
  * writes a review file listing every shaky word, every join it made, and everything
    it left out, so the human edit can go straight to the problem spots

Setup:
  1. Install Tesseract itself
       macOS:    brew install tesseract
       Ubuntu:   sudo apt install tesseract-ocr
       Windows:  installer from https://github.com/UB-Mannheim/tesseract/wiki
                 (then add it to PATH, or pass --tesseract "C:\\Program Files\\Tesseract-OCR\\tesseract.exe")
  2. pip install opencv-python-headless numpy
     optional: pip install pyspellchecker      (for --spell)

Usage:
  python scripts/ocr_pages.py page.png -o ego/text/
  python scripts/ocr_pages.py out/wizard-027/p229.png out/wizard-028/p213.png -o ego/text/
  python scripts/ocr_pages.py ego-pages/ -o ego/text/ --jobs 4          (every image in a folder)
  python scripts/ocr_pages.py page.png -o ego/text/ --debug --mark      (see what it decided)

Per page it writes, into the output folder:
  NAME.txt          title, then the column text, one paragraph per blank-line block
  NAME.review.txt   what to check: shaky words, joins, left-out text
  NAME.json         the same text plus confidence data, for reference
  NAME.debug.png    (with --debug) the page with boxes colored by what each line was taken for
                    green = body, red = title, blue = other text, gray = ignored, magenta = drop cap
Name the page images so they say which issue they belong to (e.g. wizard-027-ego-1.png),
or keep them in a wizard-NNN folder: the output name then includes the folder.
"""
import argparse
import difflib
import json
import os
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass, field
from pathlib import Path

try:
    import cv2
    import numpy as np
except ImportError:
    sys.exit("Missing packages. Run:  pip install opencv-python-headless numpy")

IMG_EXT = {".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp"}
MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december"
print_lock = threading.Lock()
START = time.monotonic()


def log(msg):
    t = time.monotonic() - START
    with print_lock:
        print(f"[{int(t // 60):02d}:{t % 60:05.2f}] {msg}", flush=True)


# --------------------------------------------------------------------------
# Text that is not part of the column. Edit these if a page layout needs it.
# (pattern, reason, whole_block)  whole_block=True also takes the lines around it.
# --------------------------------------------------------------------------
NOTE_PATTERNS = [
    (re.compile(r"everyone.?s\s*got\s*opinions", re.I), "footer banner", False),
    (re.compile(r"opinions\s+expressed", re.I), "disclaimer", True),
    (re.compile(r"wizard\s*[:.]?\s*(tgtc|the\s+guide)", re.I), "page footer", False),
    (re.compile(rf"({MONTHS})\s+19\d\d\s+\d{{2,3}}\b", re.I), "page footer", False),
    (re.compile(r"any\s+industry\s+professional", re.I), "reader address notice", True),
    (re.compile(r"^\W*todd\s+mcfarlane\s+(is|can|was)\b", re.I), "author note", True),
    (re.compile(r"^\W*(todd\s+)?mcfarlane\s+(is\s+one|can\s+be\s+found)", re.I), "author note", True),
]
FOOTER_WORDS = ("EVERYONES", "GOT", "OPINIONS", "EVERYONESGOTOPINIONS")
BYLINE = "BYTODDMCFARLANE"


@dataclass
class Word:
    block: int
    par: int
    line: int
    left: int
    top: int
    w: int
    h: int
    conf: float
    text: str


@dataclass
class Line:
    key: tuple
    words: list
    left: int = 0
    top: int = 0
    right: int = 0
    bottom: int = 0
    h: float = 0.0       # typical letter height (75th percentile of word heights)
    conf: float = 0.0
    role: str = "body"   # body | title | note | ignore
    why: str = ""
    col: int = 0

    def text(self, mark=False, thr=60):
        if not mark:
            return " ".join(w.text for w in self.words)
        return " ".join(f"[[{w.text}]]" if w.conf < thr else w.text for w in self.words)

    @property
    def plain(self):
        return self.text()


# --------------------------------------------------------------------------
# Image preparation
# --------------------------------------------------------------------------
def prepare(path: Path, width_target: int):
    img = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("could not read image")
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape
    scale = 1.0
    if width_target:
        if w < 1800:
            scale = min(4.0, width_target / w)
        elif w > 3200:
            scale = 3000 / w
    if abs(scale - 1) > 0.01:
        gray = cv2.resize(gray, None, fx=scale, fy=scale,
                          interpolation=cv2.INTER_CUBIC if scale > 1 else cv2.INTER_AREA)
    # Even out tinted / gradient backgrounds: estimate the paper by removing the ink, then divide it out.
    k = max(15, int(gray.shape[1] * 0.012) | 1)
    bg = cv2.dilate(gray, np.ones((k, k), np.uint8))
    bg = cv2.medianBlur(bg, 31)
    norm = cv2.divide(gray, bg, scale=255)
    return norm, scale, (w, h)


def find_dropcap(norm):
    """Return (x, y, w, h) of a big drop cap at the start of a column, or None."""
    ink = (norm < 190).astype(np.uint8)
    n, _, stats, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    comps = [tuple(int(v) for v in s) for s in stats[1:] if s[4] >= 20]
    heights = [c[3] for c in comps if 6 <= c[3] <= 150]
    if len(heights) < 50:
        return None
    hm = float(np.median(heights))
    found = []
    for (x, y, w, h, a) in comps:
        if not (3.0 * hm <= h <= 10 * hm) or h < 36:
            continue
        if not (0.3 <= w / h <= 1.6) or a / (w * h) > 0.8 or a / (w * h) < 0.12:
            continue
        cy = y + h / 2
        neigh = [c[3] for c in comps
                 if x + w <= c[0] <= x + w + 2.5 * h and abs((c[1] + c[3] / 2) - cy) < h / 2 and c[3] >= 0.15 * hm]
        if len(neigh) >= 5 and float(np.median(neigh)) < 0.45 * h:
            found.append((y, x, y, w, h))
    if not found:
        return None
    found.sort()
    _, x, y, w, h = found[0]
    return (x, y, w, h)


# --------------------------------------------------------------------------
# Tesseract
# --------------------------------------------------------------------------
def run_tesseract(tess, img, psm, lang, tsv=True, whitelist=None):
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / "in.png"
        cv2.imwrite(str(p), img)
        cmd = [tess, str(p), "stdout", "--psm", str(psm), "-l", lang]
        if whitelist:
            cmd += ["-c", f"tessedit_char_whitelist={whitelist}"]
        if tsv:
            cmd += ["-c", "preserve_interword_spaces=0", "tsv"]
        env = dict(os.environ, OMP_THREAD_LIMIT="1")
        r = subprocess.run(cmd, capture_output=True, text=True, env=env)
        if r.returncode != 0:
            raise RuntimeError(r.stderr.strip() or f"tesseract exit {r.returncode}")
        return r.stdout


def parse_words(tsv):
    words = []
    for row in tsv.splitlines()[1:]:
        p = row.split("\t")
        if len(p) < 12 or p[0] != "5":
            continue
        text = p[11].strip()
        conf = float(p[10])
        if not text or conf < 0:
            continue
        words.append(Word(int(p[2]), int(p[3]), int(p[4]), int(p[6]), int(p[7]), int(p[8]), int(p[9]), conf, text))
    return words


def build_lines(words):
    groups = {}
    for w in words:
        groups.setdefault((w.block, w.par, w.line), []).append(w)
    lines = []
    for key, ws in groups.items():
        ws.sort(key=lambda w: w.left)
        ln = Line(key=key, words=ws)
        ln.left = min(w.left for w in ws)
        ln.top = min(w.top for w in ws)
        ln.right = max(w.left + w.w for w in ws)
        ln.bottom = max(w.top + w.h for w in ws)
        ln.h = float(np.percentile([w.h for w in ws], 75))
        ln.conf = statistics.mean(w.conf for w in ws)
        lines.append(ln)
    return lines


# --------------------------------------------------------------------------
# Deciding what each line is
# --------------------------------------------------------------------------
def letters_only(s):
    return re.sub(r"[^A-Za-z]", "", s).upper()


def classify(lines, page_h):
    cand = [l for l in lines if l.conf >= 50 and len(l.words) >= 3]
    body_h = statistics.median(l.h for l in cand) if cand else statistics.median(l.h for l in lines)
    note_blocks = {}
    for l in lines:
        txt = l.plain
        for pat, why, whole in NOTE_PATTERNS:
            if pat.search(txt):
                l.role, l.why = "note", why
                if whole:
                    note_blocks[l.key[0]] = why
                break
    for l in lines:
        if l.role == "note":
            continue
        txt = l.plain
        toks = txt.split()
        letters = letters_only(txt)
        in_lower = l.top > 0.80 * page_h
        # letter-spaced banner/byline: B Y  T O D D  M c F A R L A N E
        if len(toks) >= 3 and (sum(len(t.strip("*.,")) == 1 for t in toks) / len(toks) >= 0.5
                               or statistics.mean(len(t) for t in toks) <= 2.2):
            l.role, l.why = "note", "letter-spaced banner or byline"
        elif letters and difflib.SequenceMatcher(None, letters, BYLINE).ratio() >= 0.7 and len(letters) <= 20:
            l.role, l.why = "note", "byline"
        elif in_lower and txt.upper() == txt and any(
                difflib.SequenceMatcher(None, letters, f).ratio() >= 0.75 for f in FOOTER_WORDS):
            l.role, l.why = "note", "footer banner"
        elif l.top > 0.88 * page_h and re.match(r"^\W*\d{3}\b", txt):
            l.role, l.why = "note", "page number"
    for l in lines:
        if l.role == "body" and l.key[0] in note_blocks:
            l.role, l.why = "note", note_blocks[l.key[0]]
    # title: clearly larger than body text, readable, in the upper part of the page
    for l in lines:
        if l.role != "body":
            continue
        alpha = sum(c.isalpha() for c in l.plain) / max(1, len(l.plain))
        if l.h >= 1.6 * body_h and l.conf >= 55 and alpha >= 0.6 and len(l.words) <= 8 and l.top < 0.45 * page_h:
            l.role, l.why = "title", "large type"
    # everything else must look like body text
    for l in lines:
        if l.role != "body":
            continue
        if not (0.65 * body_h <= l.h <= 1.45 * body_h):
            l.role, l.why = "note", "different type size (caption, ad or art)"
        elif l.conf < 40:
            l.role, l.why = "ignore", f"very low confidence ({l.conf:.0f}), probably artwork"
        elif letters_only(l.plain) == "" or (len(l.words) == 1 and len(l.plain) <= 2 and l.conf < 80):
            l.role, l.why = "ignore", "stray marks"
    return body_h


def scrub_words(body):
    """Drop junk the artwork leaves in a body line: stray ~ marks, and runs of short,
    low-confidence capital-letter fragments at either end of a line (FAR FS NN .B)."""
    dropped = []

    def junk(w):
        return (w.conf < 60 and len(w.text) <= 4 and not re.search(r"[a-z0-9]", w.text)
                and w.text not in ("I", "A", "OK", "TV", "DC", "II", "III"))

    for l in body:
        ws = []
        for w in l.words:
            if re.fullmatch(r"[~^_¬]+", w.text):
                dropped.append(f"{w.text!r} in line at y={l.top}")
            else:
                ws.append(w)
        for end in (-1, 0):
            while len(ws) > 1 and junk(ws[end]) and any(x.conf >= 85 for x in ws):
                w = ws.pop(end)
                dropped.append(f"{w.text!r} (conf {w.conf:.0f}) at the edge of line at y={l.top}")
        if len(ws) != len(l.words) and ws:
            l.words = ws
            l.left = min(w.left for w in ws)
            l.right = max(w.left + w.w for w in ws)
            l.conf = statistics.mean(w.conf for w in ws)
    return dropped


# --------------------------------------------------------------------------
# Reading order and paragraphs
# --------------------------------------------------------------------------
TERMINAL = re.compile(r"[.!?…][”\"’')\]]*$")


def order_and_paragraphs(body, body_h, cap):
    if not body:
        return [], []
    widths = [l.right - l.left for l in body]
    colw = float(np.percentile(widths, 80))
    body_sorted = sorted(body, key=lambda l: l.left)
    cols, cur = [], [body_sorted[0]]
    for l in body_sorted[1:]:
        if l.left - cur[-1].left > 0.35 * colw:
            cols.append(cur)
            cur = [l]
        else:
            cur.append(l)
    cols.append(cur)
    cols.sort(key=lambda c: min(l.left for l in c))

    paras, joins = [], []  # paras: list of list[Line]
    prev_line = None
    for ci, col in enumerate(cols):
        col.sort(key=lambda l: l.top)
        for l in col:
            l.col = ci
        left_ref = float(np.percentile([l.left for l in col], 20))
        right_ref = float(np.percentile([l.right for l in col], 80))
        for li, l in enumerate(col):
            beside_cap = bool(cap) and l.left >= cap[0] + cap[2] - 8 and cap[1] - body_h <= l.top <= cap[1] + cap[3]
            indent = l.left - left_ref
            new = False
            if prev_line is None:
                new = True
            elif li == 0:
                # new column: continue the paragraph unless the last one ended or this line is indented
                new = indent > 0.7 * body_h or bool(TERMINAL.search(prev_line.plain))
            else:
                p = col[li - 1]
                if indent > 0.7 * body_h and not (beside_cap and p.top >= cap[1] - body_h):
                    new = True
                elif TERMINAL.search(p.plain) and p.right < right_ref - 0.25 * colw:
                    new = True
            if new:
                paras.append([l])
            else:
                paras[-1].append(l)
            prev_line = l
    return paras, cols


HYPHEN_END = re.compile(r"[-‐‑¬]$")
_dict = {"sp": None, "tried": False}


def dictionary():
    """pyspellchecker if it is installed (used to tell 'adult-themed' from 'nowa-days')."""
    if not _dict["tried"]:
        _dict["tried"] = True
        try:
            from spellchecker import SpellChecker
            _dict["sp"] = SpellChecker()
        except ImportError:
            _dict["sp"] = None
    return _dict["sp"]


def known(w):
    sp = dictionary()
    return bool(sp) and w.lower().replace("’", "'") in sp


def join_lines(lines, mark, thr, joins, para_no):
    out = lines[0].text(mark, thr)
    for nxt in lines[1:]:
        t = nxt.text(mark, thr)
        if HYPHEN_END.search(out) and re.match(r"[\[a-z]", t):
            a = re.search(r"([\w’']+)[-‐‑¬]$", out)
            b = re.match(r"([\w’']+)", t)
            x, y = (a.group(1) if a else ""), (b.group(1) if b else "")
            # keep the hyphen only when the whole isn't a word but both halves are (adult-themed)
            keep = bool(dictionary()) and not known(x + y) and known(x) and known(y) and len(x) > 2 and len(y) > 2
            joins.append(f"paragraph {para_no}: {x}- + {y}  ->  " + (f"{x}-{y} (kept hyphen)" if keep else x + y))
            out = (out if keep else HYPHEN_END.sub("", out)) + t
        else:
            out = out + " " + t
    return out


def clean(s):
    s = re.sub(r"(?<![\w|])\|(?=['’]\w)", "I", s)          # |'m
    s = re.sub(r"(?<![\w])\|(?![\w|])", "I", s)             # lone |
    s = re.sub(r"(?<![\w])\|(?=[tfns]\b)", "I", s)          # |t |f |n |s
    s = re.sub(r"(?<![\w])l(?=['’](?:m|ll|ve|d)\b)", "I", s)  # l'm
    s = re.sub(r"\s+([,.;:!?”’)])", r"\1", s)
    s = re.sub(r"\s{2,}", " ", s)
    # straight quotes -> typographic
    s = re.sub(r'(^|[\s(\[—–-])"', r"\1“", s)
    s = s.replace('"', "”")
    s = re.sub(r"(^|[\s(\[—–“-])'", r"\1‘", s)
    s = s.replace("'", "’")
    s = re.sub(r"‘(?=\d0s\b|em\b)", "’", s)
    return s.strip()


END_MARK = re.compile(r"(?<=[.!?”\"’])\s+[wWvV*✱■◆❖•]\s*$")


# --------------------------------------------------------------------------
# One page
# --------------------------------------------------------------------------
def process(path: Path, out_base: Path, args, tess):
    t0 = time.monotonic()
    norm, scale, orig = prepare(path, args.width)
    page_h = norm.shape[0]
    review = []
    cap = None if args.no_dropcap else find_dropcap(norm)
    cap_letter = ""
    if cap:
        x, y, w, h = cap
        pad = 10
        crop = norm[max(0, y - pad): y + h + pad, max(0, x - pad): x + w + pad]
        crop = np.where(crop < 190, 0, 255).astype(np.uint8)
        crop = cv2.copyMakeBorder(crop, 25, 25, 25, 25, cv2.BORDER_CONSTANT, value=255)
        try:
            cap_letter = re.sub(r"[^A-Z]", "", run_tesseract(tess, crop, 10, args.lang, tsv=False,
                                                             whitelist="ABCDEFGHIJKLMNOPQRSTUVWXYZ").upper())[:1]
        except RuntimeError:
            cap_letter = ""
        norm = norm.copy()
        norm[max(0, y - 4): y + h + 4, max(0, x - 4): x + w + 4] = 255
        if not cap_letter:
            review.append("Drop cap found but its letter could not be read: check the first word.")

    words = parse_words(run_tesseract(tess, norm, args.psm, args.lang))
    if not words:
        raise RuntimeError("no text found")
    lines = build_lines(words)
    body_h = classify(lines, page_h)

    # put the drop cap back on the first line that sits beside it
    cap_line = None
    if cap and cap_letter:
        right = cap[0] + cap[2]
        beside = [l for l in lines if l.role == "body" and right - 8 <= l.left <= right + 0.8 * cap[3]
                  and abs(l.top - cap[1]) < 1.5 * body_h]
        if beside:
            cap_line = min(beside, key=lambda l: (l.left - right) + abs(l.top - cap[1]))
            cap_line.words[0].text = cap_letter + cap_line.words[0].text
        else:
            review.append(f"Drop cap read as '{cap_letter}' but no line was found beside it: add it by hand.")

    # shaky "body" lines above where the real column text starts are masthead or byline art
    solid = [l for l in lines if l.role == "body" and l.conf >= 80 and len(l.words) >= 5]
    if solid:
        text_top = min(l.top for l in solid)
        for l in lines:
            if l.role == "body" and l.top < text_top - 1.5 * body_h and l.conf < 80:
                l.role, l.why = "ignore", "above the column text (masthead or byline art)"
    body = [l for l in lines if l.role == "body"]
    scrubbed = scrub_words(body)
    title_lines = sorted((l for l in lines if l.role == "title"), key=lambda l: (l.top, l.left))
    paras_lines, cols = order_and_paragraphs(body, body_h, cap)
    joins = []
    paras = [clean(join_lines(p, False, 0, joins, i + 1)) for i, p in enumerate(paras_lines)]
    marked = [clean(join_lines(p, True, args.thr, [], i + 1)) for i, p in enumerate(paras_lines)]
    if paras:
        stripped = END_MARK.sub("", paras[-1])
        if stripped != paras[-1]:
            paras[-1] = stripped
            marked[-1] = END_MARK.sub("", marked[-1])
    title = clean(" ".join(l.plain for l in title_lines))
    title = re.sub(r"[^\w’‘“”'\"?!.,:;&\- ]", "", title).strip()
    if title.isupper() and len(title) > 3:
        title = title.title()
    if not title:
        review.append("Title not detected: type it in by hand.")

    # ---- review report
    low = [(l, [w for w in l.words if w.conf < args.thr]) for l in body]
    low = [(l, ws) for l, ws in low if ws]
    nwords = sum(len(l.words) for l in body)
    nlow = sum(len(ws) for _, ws in low)
    mean_conf = statistics.mean(w.conf for l in body for w in l.words) if body else 0.0
    weird = re.compile(r"[~¬^<>{}\\_]|(?<!\d0)\d[A-Za-z]|[A-Za-z]\d")
    spell_hits = []
    if args.spell:
        try:
            from spellchecker import SpellChecker
            sp = SpellChecker()
            for l in body:
                for w in l.words:
                    t = re.sub(r"[^A-Za-z’']", "", w.text).replace("’", "'")
                    if len(t) >= 4 and t[0].islower() and t.lower() not in sp:
                        spell_hits.append((l, w.text))
        except ImportError:
            review.append("--spell needs:  pip install pyspellchecker")
    rep = [f"REVIEW  {path.name}",
           f"{len(paras)} paragraphs, {nwords} words, mean confidence {mean_conf:.0f}%, "
           f"{nlow} words under {args.thr}% (marked [[like this]] with --mark)", ""]
    if review:
        rep += ["Needs attention:"] + [f"  - {r}" for r in review] + [""]
    if cap_letter:
        rep += [f"Drop cap read as '{cap_letter}' and put back on the first line.", ""]
    rep += ["Shaky words (line by line, in reading order):"]
    shown = 0
    for p_i, p in enumerate(marked):
        for m in re.finditer(r"[^.!?]*\[\[.+?\]\][^.!?]*[.!?]?", p):
            rep.append(f"  paragraph {p_i + 1}: …{m.group(0).strip()}")
            shown += 1
    if not shown:
        rep.append("  (none)")
    odd = [w.text for l in body for w in l.words if weird.search(w.text)]
    if odd:
        rep += ["", "Odd characters in: " + ", ".join(sorted(set(odd)))]
    if spell_hits:
        rep += ["", "Not in the dictionary (--spell): " + ", ".join(sorted({w for _, w in spell_hits}))]
    if scrubbed:
        rep += ["", "Junk words removed (artwork noise):"] + [f"  {d}" for d in scrubbed]
    if joins:
        rep += ["", "Hyphens removed at line ends (check real compounds like middle-ground):"] + [f"  {j}" for j in joins]
    left_out = [l for l in lines if l.role in ("note", "ignore")]
    rep += ["", "Text left out of the column:"]
    for l in sorted(left_out, key=lambda l: (l.top, l.left)):
        rep.append(f"  [{l.why}] y={l.top}: {l.plain[:110]}")
    if not left_out:
        rep.append("  (none)")

    # ---- files
    out_base.parent.mkdir(parents=True, exist_ok=True)
    body_txt = "\n\n".join(marked if args.mark else paras)
    out_base.with_suffix(".txt").write_text((title or "[TITLE NOT DETECTED]") + "\n\n" + body_txt + "\n", encoding="utf-8")
    out_base.with_suffix(".review.txt").write_text("\n".join(rep) + "\n", encoding="utf-8")
    out_base.with_suffix(".json").write_text(json.dumps({
        "source": str(path), "title": title, "paragraphs": paras, "text": "\n\n".join(paras),
        "drop_cap": cap_letter or None, "mean_confidence": round(mean_conf, 1),
        "words": nwords, "low_confidence_words": nlow,
        "low_confidence": [{"word": w.text, "confidence": round(w.conf), "line": l.plain}
                           for l, ws in low for w in ws],
        "left_out": [{"reason": l.why, "text": l.plain} for l in left_out],
        "needs_attention": review,
    }, indent=2, ensure_ascii=False), encoding="utf-8")

    if args.debug:
        vis = cv2.cvtColor(norm, cv2.COLOR_GRAY2BGR)
        colors = {"body": (60, 170, 60), "title": (40, 40, 220), "note": (200, 110, 30), "ignore": (150, 150, 150)}
        for l in lines:
            cv2.rectangle(vis, (l.left, l.top), (l.right, l.bottom), colors[l.role], 2)
        if cap:
            cv2.rectangle(vis, (cap[0], cap[1]), (cap[0] + cap[2], cap[1] + cap[3]), (200, 0, 200), 3)
        cv2.imwrite(str(out_base.with_suffix(".debug.png")), vis)

    return {"name": out_base.name, "paras": len(paras), "words": nwords, "conf": mean_conf,
            "low": nlow, "title": bool(title), "cap": cap_letter, "secs": time.monotonic() - t0}


def out_name(path: Path):
    m = re.fullmatch(r"wizard-\d{3}", path.parent.name)
    return f"{path.parent.name}-{path.stem}" if m else path.stem


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("inputs", nargs="+", type=Path, help="page images and/or folders of page images")
    ap.add_argument("-o", "--out", type=Path, required=True, help="output folder (created if needed)")
    ap.add_argument("--jobs", "-j", type=int, default=max(1, (os.cpu_count() or 2) // 2), help="pages at once")
    ap.add_argument("--lang", default="eng")
    ap.add_argument("--psm", type=int, default=3, help="Tesseract page segmentation mode (default 3, automatic)")
    ap.add_argument("--width", type=int, default=2400, help="upscale small scans to this width (0 = never resize)")
    ap.add_argument("--thr", type=int, default=60, help="words under this confidence are flagged (default 60)")
    ap.add_argument("--mark", action="store_true", help="wrap shaky words in [[ ]] inside the .txt")
    ap.add_argument("--spell", action="store_true", help="also list words missing from a dictionary")
    ap.add_argument("--no-dropcap", action="store_true", help="turn off drop cap handling")
    ap.add_argument("--debug", action="store_true", help="save an annotated image of each page")
    ap.add_argument("--recursive", action="store_true", help="look inside subfolders of folder inputs")
    ap.add_argument("--tesseract", default="tesseract", help="path to the tesseract program")
    args = ap.parse_args()

    tess = shutil.which(args.tesseract) or args.tesseract
    if not shutil.which(tess) and not Path(tess).exists():
        sys.exit("Tesseract not found. Install it (see the top of this script) or pass --tesseract PATH.")

    pages = []
    for p in args.inputs:
        if p.is_dir():
            it = p.rglob("*") if args.recursive else p.iterdir()
            pages += sorted((f for f in it if f.suffix.lower() in IMG_EXT and ".debug" not in f.name),
                            key=lambda f: [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", str(f))])
        elif p.exists():
            pages.append(p)
        else:
            log(f"not found: {p}")
    if not pages:
        sys.exit("No page images found.")
    log(f"{len(pages)} page(s) -> {args.out}/   ({min(args.jobs, len(pages))} at a time)")

    results, failed = [], []
    with ThreadPoolExecutor(max_workers=max(1, min(args.jobs, len(pages)))) as pool:
        futs = {pool.submit(process, p, args.out / out_name(p), args, tess): p for p in pages}
        for f in as_completed(futs):
            p = futs[f]
            try:
                r = f.result()
                results.append(r)
                log(f"{p.name}: {r['paras']} paragraphs, {r['words']} words, {r['conf']:.0f}% confident, "
                    f"{r['low']} shaky, drop cap {r['cap'] or '-'}, title {'ok' if r['title'] else 'MISSING'}, {r['secs']:.1f}s")
            except Exception as e:
                failed.append(p)
                log(f"{p.name}: FAILED  {e}")
    if results:
        print()
        print(f"{'Page':<34}{'Paras':>6}{'Words':>7}{'Conf':>6}{'Shaky':>7}  Notes")
        print("-" * 70)
        for r in sorted(results, key=lambda r: r["name"]):
            notes = []
            if not r["title"]:
                notes.append("no title")
            if r["conf"] < 80:
                notes.append("low confidence")
            print(f"{r['name']:<34}{r['paras']:>6}{r['words']:>7}{r['conf']:>5.0f}%{r['low']:>7}  {', '.join(notes)}")
        print(f"\nOutput in {args.out}/   Start with the .review.txt files for pages marked above.")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
