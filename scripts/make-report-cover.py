#!/usr/bin/env python3
"""Render page 1 of the final report to the cover image used by index.html.

Chapter 02 of index.html shows the report as a cover spread. No designed cover
asset exists, so the cover is page 1 of the PDF rendered to a bitmap and
committed. This script records that step rather than leaving it to memory.

    npm run cover            # or: python scripts/make-report-cover.py

Regenerating needs Python with PyMuPDF (`pip install pymupdf`). Nothing else
does: `res/images/report-cover.jpg` is committed, so the site build, the tests
and CI never run this.

PyMuPDF is used because it is the only PDF renderer available in the project
environment; there is no poppler and no node canvas, which is why this step is
Python rather than Node like the rest of scripts/.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "report" / "triple-helix-sri-lanka-2026-final-report.pdf"
OUT = ROOT / "res" / "images" / "report-cover.jpg"
WIDTH = 1400
QUALITY = 86


def render(pdf: Path, out: Path, width: int, quality: int) -> None:
    try:
        import fitz  # PyMuPDF
    except ImportError:
        sys.exit(
            "PyMuPDF is not installed. Install it with `pip install pymupdf`, "
            "or leave the committed res/images/report-cover.jpg as it is."
        )

    if not pdf.is_file():
        sys.exit(f"report not found: {pdf}")

    with fitz.open(pdf) as doc:
        if doc.page_count < 1:
            sys.exit(f"no pages in {pdf}")
        page = doc.load_page(0)
        # Scale so the rendered bitmap is exactly `width` CSS-independent pixels
        # wide; the page box drives the height, so the cover keeps its aspect.
        zoom = width / page.rect.width
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
        out.parent.mkdir(parents=True, exist_ok=True)
        pix.pil_save(out, format="JPEG", quality=quality, optimize=True)

    print(f"{out.relative_to(ROOT)}  {pix.width}x{pix.height}  {out.stat().st_size} bytes")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pdf", type=Path, default=PDF)
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--width", type=int, default=WIDTH)
    ap.add_argument("--quality", type=int, default=QUALITY)
    args = ap.parse_args()
    render(args.pdf, args.out, args.width, args.quality)


if __name__ == "__main__":
    main()
