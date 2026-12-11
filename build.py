#!/usr/bin/env python3
"""Build the static site: copy src/ to site/, and cv.pdf to site/cv.pdf.

Standard library only:  python3 build.py
"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT = ROOT / "site"
CV = ROOT / "cv.pdf"


def build() -> None:
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SRC, OUT, ignore=shutil.ignore_patterns(".DS_Store", "Thumbs.db"))
    if CV.exists():
        shutil.copy2(CV, OUT / "cv.pdf")
    else:
        print("note: cv.pdf is missing from the repo root, so the CV links will 404 until it is added")
    files = [f for f in OUT.rglob("*") if f.is_file()]
    size = sum(f.stat().st_size for f in files)
    print(f"built {OUT.relative_to(ROOT)}/  ({len(files)} files, {size / 1024:.0f} KB)")


if __name__ == "__main__":
    build()
