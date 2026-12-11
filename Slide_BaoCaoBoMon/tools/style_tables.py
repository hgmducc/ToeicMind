"""Post-build step for decks made by build_deck.py: apply the slide-builder table convention.

- header row: accent fill (theme Accent 1), light bold text (theme Background 1)
- first column: bold
- a highlighted body row (accent fill from 'highlight_row') turns dark ink (theme Text 1) so it stays
  distinct from the accent header

Uses theme colour slots only, so the deck still re-themes. Idempotent: running it twice changes nothing more.

    py style_tables.py in.pptx out.pptx
"""
import sys

from pptx import Presentation
from pptx.enum.dml import MSO_THEME_COLOR


def theme_slot(cell):
    try:
        return cell.fill.fore_color.theme_color
    except Exception:
        return None


def style_cell(cell, fill=None, font=None, bold=None):
    if fill is not None:
        cell.fill.solid()
        cell.fill.fore_color.theme_color = fill
    for para in cell.text_frame.paragraphs:
        for run in para.runs:
            if font is not None:
                run.font.color.theme_color = font
            if bold is not None:
                run.font.bold = bold


def main(src, dst):
    prs = Presentation(src)
    changed = 0
    for sno, slide in enumerate(prs.slides, 1):
        for shape in slide.shapes:
            if not shape.has_table:
                continue
            tbl = shape.table
            for c in range(len(tbl.columns)):
                style_cell(tbl.cell(0, c), MSO_THEME_COLOR.ACCENT_1, MSO_THEME_COLOR.BACKGROUND_1, True)
            for r in range(1, len(tbl.rows)):
                highlighted = theme_slot(tbl.cell(r, 0)) == MSO_THEME_COLOR.ACCENT_1
                for c in range(len(tbl.columns)):
                    cell = tbl.cell(r, c)
                    if highlighted:
                        style_cell(cell, MSO_THEME_COLOR.TEXT_1, MSO_THEME_COLOR.BACKGROUND_1, True)
                    elif c == 0:
                        style_cell(cell, bold=True)
            changed += 1
            print(f"slide {sno}: table '{shape.name}' styled ({len(tbl.rows)}x{len(tbl.columns)})")
    prs.save(dst)
    print(f"{changed} table(s) -> {dst}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
