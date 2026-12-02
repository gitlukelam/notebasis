#!/usr/bin/env python3
"""make_og_images.py — render one Open Graph card per published note.

Writes public/og/<slug>.png (1200×630) and public/og/default.png. Cards carry
the name, ticker and one-liner only: never a price, because a card can outlive
the figure it would show.

Run before `npm run build` when content changes:

    python3 scripts/make_og_images.py

Requires Pillow and a macOS system font. The images are committed, so the
build itself needs neither.
"""

from __future__ import annotations

import json
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content" / "assets"
OUT = ROOT / "public" / "og"

W, H = 1200, 630
CREAM = (251, 250, 248)
INK = (23, 24, 26)
MUTE = (107, 108, 112)
ACCENT = (138, 47, 29)
RULE = (232, 226, 214)

FONT_CANDIDATES = [
    ("/System/Library/Fonts/Supplemental/Georgia Bold.ttf", "/System/Library/Fonts/Supplemental/Georgia.ttf"),
    ("/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf"),
    ("/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf", "/System/Library/Fonts/Supplemental/Times New Roman.ttf"),
]


def pick_fonts() -> tuple[str, str]:
    for bold, regular in FONT_CANDIDATES:
        if Path(bold).exists() and Path(regular).exists():
            return bold, regular
    raise SystemExit("no suitable system font found")


BOLD, REGULAR = pick_fonts()


def load(path: str, size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.truetype(path, size, index=0)


def wrap(draw: ImageDraw.ImageDraw, text: str, font, width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    line = ""
    for word in words:
        trial = f"{line} {word}".strip()
        if draw.textlength(trial, font=font) <= width:
            line = trial
        else:
            if line:
                lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def card(title: str, kicker: str, body: str, foot: str, path: Path) -> None:
    img = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(img)

    # A single accent rule, and nothing else decorative.
    d.rectangle([0, 0, W, 10], fill=ACCENT)

    f_kicker = load(BOLD, 26)
    f_title = load(BOLD, 64)
    f_body = load(REGULAR, 34)
    f_foot = load(REGULAR, 24)

    x, y = 84, 92
    d.text((x, y), kicker.upper(), font=f_kicker, fill=ACCENT)
    y += 56

    for line in wrap(d, title, f_title, W - 2 * x)[:3]:
        d.text((x, y), line, font=f_title, fill=INK)
        y += 74

    y += 18
    if body:
        # Keep the block clear of the footer rule: however long the title ran,
        # the body gets only the room that is left.
        room = (H - 108) - 24 - y
        max_lines = max(1, min(4, room // 48))
        for line in wrap(d, body, f_body, W - 2 * x)[:max_lines]:
            d.text((x, y), line, font=f_body, fill=MUTE)
            y += 48

    d.line([x, H - 108, W - x, H - 108], fill=RULE, width=2)
    d.text((x, H - 82), foot, font=f_foot, fill=MUTE)
    site = "notebasis.com"
    d.text((W - x - d.textlength(site, font=f_foot), H - 82), site, font=f_foot, fill=ACCENT)

    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "PNG", optimize=True)


def main() -> int:
    assets = sorted(CONTENT.glob("*.json"))
    for f in assets:
        a = json.loads(f.read_text(encoding="utf-8"))
        name = a.get("name") or a.get("ticker") or a["slug"]
        ticker = a.get("ticker")
        title = f"{name} ({ticker})" if ticker and ticker.upper() not in name.upper() else name
        kicker = "Stock" if a.get("asset_class") == "stock" else "Crypto network"
        body = a.get("one_liner") or a.get("summary") or ""
        foot = f"Written {a.get('written', '—')} · 10 questions, no price targets"
        card(title, kicker, body, foot, OUT / f"{a['slug']}.png")

    card(
        "Note Basis",
        "Research notes",
        "The quickest way to understand any company. Ten questions, sources on every number, no price targets.",
        "Stocks and crypto networks",
        OUT / "default.png",
    )
    print(f"wrote {len(assets)} cards + default to {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
