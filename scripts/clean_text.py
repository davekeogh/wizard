#!/usr/bin/env python3
"""Mechanical clean-up of the OCR text in a site's text/ folder (ego/text/*.txt).

Only rule-based fixes, so the wording is never changed:
  - joins a paragraph that stops mid-sentence onto the next one, when the next starts
    with a lowercase letter (OCR breaks text beside drop caps and pictures);
  - rejoins words split across lines ("inter- view" -> "interview"; a real compound
    such as "twenty- five" -> "twenty-five", checked against a dictionary);
  - fixes stray characters: a lone "|" read for "I", a matched "{" "}" pair for brackets, and
    marks such as ~ _ ^ = \\ left by specks on the page;
  - tidies spacing (double spaces, a space before punctuation).

The first block of a column's first page is its title and is left alone.
Re-running it is safe: text that is already clean is not changed.

  python scripts/clean_text.py ego/text            # clean every ego/text/*.txt in place
  python scripts/clean_text.py ego/text --dry-run  # report what would change
Needs pyspellchecker (pip install pyspellchecker) for split words.
"""
import argparse
import glob
import os
import re

try:
    from spellchecker import SpellChecker
    SPELL = SpellChecker()
except ImportError:
    SPELL = None

END = re.compile(r'[.!?…:;,"”’\')\]—–-]$')   # a block ending like this is not cut mid-sentence


def known(word):
    return SPELL is not None and word.lower() in SPELL


def fix_hyphen(m):
    left, right = m.group(1), m.group(2)
    lw = re.search(r"[A-Za-z]+$", left).group(0)
    rw = re.match(r"[a-z]+", right).group(0)
    if known(lw + rw) or not (known(lw) and known(rw)):
        return left + right              # one word broken at the line end
    return left + "-" + right            # a real compound


def fix_braces(t):
    """OCR reads ( ) as { }, but also reads l as }: only change a brace that has a partner."""
    chars, opened = list(t), []
    for i, c in enumerate(chars):
        if c in "({":
            opened.append(i)
        elif c in ")}" and opened:
            j = opened.pop()
            chars[j], chars[i] = "(", ")"
    return "".join(chars)


def fix_line(t):
    t = re.sub(r"(?<=\s)\|(?=\s)|^\|(?=\s)", "I", t)               # "so | remember" -> "so I remember"
    t = re.sub(r"(?<=\s)[~_^=\\]+(?=\s)|^[~_^=\\]+\s+|\s+[~_^=\\]+$", " ", t)
    t = fix_braces(t)
    t = re.sub(r"(\w*[a-z])- ([a-z]\w*)", fix_hyphen, t)            # "inter- view"
    t = re.sub(r"\s+([,.;:!?])(?=\s|$)", r"\1", t)                 # "word ," -> "word,"
    t = re.sub(r"[ \t]{2,}", " ", t)
    return t.strip()


def clean(text, keep_first):
    blocks = [b.strip() for b in re.split(r"\n\s*\n", text) if b.strip()]
    head = blocks[:1] if keep_first else []
    body = [fix_line(" ".join(b.split())) for b in (blocks[1:] if keep_first else blocks)]
    out = []
    for b in body:
        if not b:
            continue
        if out and b[0].islower() and not re.search(r'[.!?…]["”’\')]?$', out[-1]):
            prev = out.pop()
            if prev.endswith("-") and re.match(r"[a-z]", b):       # "inter-" + "view ..."
                word = re.search(r"([A-Za-z]+)-$", prev)
                nxt = re.match(r"[a-z]+", b).group(0)
                if word and (known(word.group(1) + nxt) or not known(word.group(1))):
                    out.append(prev[:-1] + b)
                    continue
            out.append(prev + " " + b)
        else:
            out.append(b)
    return "\n\n".join(head + out) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    if SPELL is None:
        print("note: pyspellchecker is not installed, so split words are always joined")
    changed = 0
    for f in sorted(glob.glob(os.path.join(a.folder, "wizard-*-*.txt"))):
        if f.endswith(".review.txt"):
            continue
        raw = open(f, encoding="utf-8").read()
        keep_first = bool(re.search(r"-ego-1\.txt$", f))
        new = clean(raw, keep_first)
        if new != raw:
            changed += 1
            before = len([b for b in re.split(r"\n\s*\n", raw) if b.strip()])
            after = len([b for b in re.split(r"\n\s*\n", new) if b.strip()])
            print(f"{os.path.basename(f)}: {before} -> {after} paragraphs")
            if not a.dry_run:
                open(f, "w", encoding="utf-8").write(new)
    print(f"{changed} file(s) {'would change' if a.dry_run else 'changed'}")


if __name__ == "__main__":
    main()
