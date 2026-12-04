#!/usr/bin/env python3
"""Build the two display webfonts from the OFL source fonts.

Collects every character used in site/*.html and site/assets/js/*.js,
subsets the source fonts to those characters, renames them (Lilita One
carries the Reserved Font Name "Lilita", so a modified copy must not use
it) and writes WOFF2 files plus the licence texts to site/assets/fonts/.

Needs: pip install fonttools brotli
Source fonts: run tools/fetch_fonts.sh first (they go to fonts-src/).
"""
import pathlib
import shutil
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
SRC = ROOT / "fonts-src"
OUT = SITE / "assets" / "fonts"

FONTS = [
    # source file, licence, output file, new family name, which characters
    ("LilitaOne-Regular.ttf", "OFL-LilitaOne.txt", "cb-display.woff2", "CB Display", "latin"),
    ("ZCOOLQingKeHuangYou-Regular.ttf", "OFL-ZCOOLQingKeHuangYou.txt", "cb-display-sc.woff2", "CB Display SC", "all"),
]


def used_text() -> str:
    parts = []
    for path in list(SITE.rglob("*.html")) + list((SITE / "assets" / "js").glob("*.js")):
        parts.append(path.read_text(encoding="utf-8"))
    return "".join(parts)


def chars_for(kind: str, text: str) -> str:
    ascii_chars = "".join(chr(c) for c in range(0x20, 0x7F))
    if kind == "latin":
        return ascii_chars + "’“”…"
    wanted = {ch for ch in text if ord(ch) > 0x7F} | set(ascii_chars)
    return "".join(sorted(wanted))


def rename(font: TTFont, family: str) -> None:
    ps = family.replace(" ", "") + "-Regular"
    values = {1: family, 2: "Regular", 3: ps, 4: family, 6: ps, 16: family, 17: "Regular"}
    name = font["name"]
    for rec in list(name.names):
        if rec.nameID in (1, 2, 3, 4, 6, 16, 17):
            name.removeNames(nameID=rec.nameID)
    for name_id, value in values.items():
        name.setName(value, name_id, 3, 1, 0x409)
        name.setName(value, name_id, 1, 0, 0)


def main() -> int:
    text = used_text()
    OUT.mkdir(parents=True, exist_ok=True)
    for src_name, lic, out_name, family, kind in FONTS:
        src = SRC / src_name
        if not src.exists():
            print(f"missing {src}; run tools/fetch_fonts.sh first", file=sys.stderr)
            return 1
        opts = subset.Options()
        opts.flavor = "woff2"
        opts.layout_features = ["*"]
        opts.name_IDs = ["*"]
        opts.notdef_outline = True
        font = subset.load_font(str(src), opts)
        sub = subset.Subsetter(opts)
        sub.populate(text=chars_for(kind, text))
        sub.subset(font)
        rename(font, family)
        if "DSIG" in font:
            del font["DSIG"]
        out = OUT / out_name
        subset.save_font(font, str(out), opts)
        shutil.copyfile(SRC / lic, OUT / lic)
        glyphs = len(font.getGlyphOrder())
        print(f"{out_name}: {glyphs} glyphs, {out.stat().st_size / 1024:.1f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
