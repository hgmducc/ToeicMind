"""Rasterize bundled Lucide SVG icons (building-powerpoint-decks/assets/icons, ISC licence) to PNG.

No SVG rasterizer (sharp, cairosvg) is installed here, so headless Chrome draws each icon on a
transparent 256x256 page. Each entry is "<icon-name>:<hex colour>" -> assets/icons/<name>_<hex>.png.

Usage: py make_icons.py
"""
import os
import pathlib
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(os.path.expanduser("~")) / ".claude/skills/building-powerpoint-decks/assets/icons"
OUT = ROOT / "assets" / "icons"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
SIZE = 256

BLUE, WHITE, LIGHT, AMBER = "2563EB", "FFFFFF", "60A5FA", "B45309"
ICONS = {
    BLUE: ["banknote", "file-text", "smartphone", "timer", "search", "calendar", "folder", "target",
           "layers", "users", "laptop", "wallet", "database", "server", "key-round", "cloud", "mail",
           "list-checks", "rocket", "refresh-cw", "brain", "clock", "badge-check", "network",
           "trophy", "trending-up", "triangle-alert", "book-open", "cpu", "clipboard-check",
           "sparkles", "user", "graduation-cap", "shield-check", "lightbulb", "route", "award", "circle-check"],
    WHITE: ["user", "graduation-cap", "shield-check", "folder", "list-checks", "rocket", "refresh-cw",
            "book-open", "cpu", "clipboard-check", "sparkles", "trophy", "database", "server", "laptop"],
    LIGHT: ["graduation-cap"],
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="icons-"))
    made = 0
    for colour, names in ICONS.items():
        for name in names:
            dst = OUT / f"{name}_{colour}.png"
            if dst.exists():
                continue
            svg = (SRC / f"{name}.svg").read_text(encoding="utf-8")
            svg = svg.replace('width="24"', f'width="{SIZE}"').replace('height="24"', f'height="{SIZE}"')
            svg = svg.replace("currentColor", f"#{colour}")
            html = tmp / f"{name}_{colour}.html"
            html.write_text(
                "<!doctype html><html><head><style>html,body{margin:0;padding:0;background:transparent;"
                f"overflow:hidden}}svg{{display:block}}</style></head><body>{svg}</body></html>",
                encoding="utf-8")
            subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                            "--default-background-color=00000000", f"--window-size={SIZE},{SIZE}",
                            f"--screenshot={dst}", html.as_uri()],
                           check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
            made += 1
    print(f"{made} icon(s) rasterized -> {OUT}")


if __name__ == "__main__":
    main()
