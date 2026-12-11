"""Compose three report screenshots into one picture for the results slide.

Layout: Hình 4.8 (Luyện thi) as a wide strip on top, Hình 4.14 (thẻ lật) and Hình 4.17 (quản lý đề) below.
Every cell is cover-cropped to its own ratio (crop, never stretch). No text is added to the picture.

    py make_montage.py OUT.png WIDTH HEIGHT [BG_HEX]
"""
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
MEDIA = os.path.join(HERE, "..", "docx_media")


def crop_to(img, ratio, fx=0.5, fy=0.5):
    """Largest crop of img with width/height == ratio, positioned by focus fx, fy (0..1)."""
    w, h = img.size
    if w / h > ratio:  # too wide: cut the sides
        nw = round(h * ratio)
        x = round((w - nw) * fx)
        return img.crop((x, 0, x + nw, h))
    nh = round(w / ratio)
    y = round((h - nh) * fy)
    return img.crop((0, y, w, y + nh))


def place(canvas, path, box, fx, fy, border):
    x0, y0, x1, y1 = box
    cw, ch = x1 - x0, y1 - y0
    img = Image.open(path).convert("RGB")
    img = crop_to(img, cw / ch, fx, fy).resize((cw, ch), Image.LANCZOS)  # same ratio: a pure scale
    canvas.paste(img, (x0, y0))
    ImageDraw.Draw(canvas).rectangle((x0, y0, x1 - 1, y1 - 1), outline=border, width=3)


def main():
    out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    bg = "#" + (sys.argv[4] if len(sys.argv) > 4 else "F7F9FA")
    gap = round(W * 0.016)
    canvas = Image.new("RGB", (W, H), bg)
    top_h = (H - gap) // 2
    half_w = (W - gap) // 2
    border = "#C9D3DC"
    place(canvas, os.path.join(MEDIA, "hinh_4.8.png"), (0, 0, W, top_h), 0.5, 0.0, border)
    place(canvas, os.path.join(MEDIA, "hinh_4.14.png"), (0, top_h + gap, half_w, H), 0.5, 0.0, border)
    place(canvas, os.path.join(MEDIA, "hinh_4.17.png"), (W - half_w, top_h + gap, W, H), 0.0, 0.0, border)
    canvas.save(out)
    print(out, canvas.size)


if __name__ == "__main__":
    main()
