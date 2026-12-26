"""Build the Yuletide companion from single-pen SVG paths (100 units per em).

DRAW ranges from -100 to 100. The page holds 0, -100 and 100 for one frame
each. Contextual alternates (calt) vary consecutive letters even at rest.

Optional artwork tools: fonttools==4.59.2 skia-pathops==0.8.0.post2 brotli==1.1.0
Run python3 scripts/yule-font/build.py only when changing the artwork.
"""
from copy import deepcopy
from math import sin, tau
from pathlib import Path
from random import Random
from unicodedata import normalize

import pathops
from fontTools import agl
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.ttLib.tables.TupleVariation import TupleVariation

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[1] / "demo/yule/loose-end-text.woff2"
PEN = 7
SCALE = 10
ACCENTS = {
    "\u0300": "M-8 21 L5 11",
    "\u0301": "M7 21 L-5 11",
    "\u0302": "M-10 11 L0 21 L10 11",
    "\u0303": "M-12 14 Q-7 22 0 16 Q7 10 12 18",
    "\u0304": "M-10 15 L10 15",
    "\u0308": "M-8 14 L-8 16 M8 14 L8 16",
    "\u030a": "M0 10 C-10 10 -9 24 0 24 C9 24 10 10 0 10 Z",
    "\u030c": "M-10 21 L0 11 L10 21",
    "\u0327": "M0 0 L-4 -8 C9 -7 5 -21 -7 -19",
}


def outline(drawing):
    # The stroke source stays editable. Browsers need filled, closed contours.
    path = pathops.Path()
    parse_path(drawing, path.getPen())
    path.stroke(PEN, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    path.convertConicsToQuads(0.06)
    path.simplify(clockwise=True)
    pen = TTGlyphPen(None)
    path.draw(TransformPen(Cu2QuPen(pen, 0.7), (SCALE, 0, 0, SCALE, 0, 0)))
    return pen.glyph()


def redraw(name, pose, points):
    # A smooth displacement across the pen, so nearby points on opposite
    # edges of a stroke travel together. Each drawing is reproducible.
    rng = Random(f"{name}:{pose}")
    a, b, c, d = (rng.random() * tau for _ in range(4))
    return [
        (round(10 * sin(a + y / 195) + 6 * sin(b + x / 125)),
         round(10 * sin(c + x / 180) + 6 * sin(d + y / 140)))
        for x, y in points
    ]


def drawing_variations(name, glyph):
    # Leave all four phantom points fixed to keep advances and baselines
    # identical across the three drawings and intermediate axis positions.
    points = list(glyph.coordinates)
    variations = []
    for pose in (-1, 1):
        region = (min(0, pose), pose, max(0, pose))
        deltas = redraw(name, pose, points) + [(0, 0)] * 4
        variation = TupleVariation({"DRAW": region}, deltas)
        variation.optimize(points + [(0, 0)] * 4, glyph.endPtsOfContours, tolerance=1)
        variations.append(variation)
    return variations


def build():
    strokes = {" ": (29, "")}
    for line in (HERE / "strokes.txt").read_text(encoding="utf-8").splitlines():
        char, width, drawing = line.split(maxsplit=2)
        strokes[char] = (int(width), drawing)

    glyphs, metrics, cmap = {}, {}, {}

    def add(name, width, glyph):
        glyph.recalcBounds(glyphs)
        glyphs[name] = glyph
        metrics[name] = (width, glyph.xMin)

    add(".notdef", 510, outline("M9 0 L9 66 L42 66 L42 0 Z M9 0 L42 66"))
    for char, (width, drawing) in strokes.items():
        name = agl.UV2AGL.get(ord(char), f"uni{ord(char):04X}")
        glyph = outline(drawing) if drawing else TTGlyphPen(None).glyph()
        add(name, width * SCALE, glyph)
        cmap[ord(char)] = name
        if char.isalpha():
            alt = deepcopy(glyph)
            alt.coordinates += GlyphCoordinates(redraw(name, 0, glyph.coordinates))
            add(name + ".alt", width * SCALE, alt)
    cmap[160] = "space"
    cmap[0x2011] = "hyphen"

    # Reuse the animated base letters for every accent and its alternate.
    for mark, drawing in ACCENTS.items():
        add(f"mark{ord(mark)}", 0, outline(drawing))
    for code in range(192, 384):
        parts = normalize("NFD", chr(code))
        if len(parts) != 2 or parts[0] not in strokes or parts[1] not in ACCENTS:
            continue
        letter, mark = parts
        name = agl.UV2AGL.get(code, f"uni{code:04X}")
        cmap[code] = name
        for suffix in ("", ".alt"):
            base = cmap[ord("ı" if letter == "i" else letter)] + suffix
            width = metrics[base][0]
            above = 0 if mark == "\u0327" else glyphs[base].yMax - PEN * SCALE // 2
            pen = TTGlyphPen(glyphs)
            pen.addComponent(base, (1, 0, 0, 1, 0, 0))
            pen.addComponent(f"mark{ord(mark)}", (1, 0, 0, 1, width // 2, above))
            add(name + suffix, width, pen.glyph())

    letters = [name for code, name in cmap.items() if chr(code).isalpha()]
    alternates = [name + ".alt" for name in letters]

    font = FontBuilder(1000, isTTF=True)
    font.setupGlyphOrder(list(glyphs))
    font.setupCharacterMap(cmap)
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics(metrics)
    font.setupHorizontalHeader(ascent=840, descent=-260)
    font.setupNameTable({
        "familyName": "Loose End Text",
        "styleName": "Regular",
        "fullName": "Loose End Text Regular",
        "psName": "LooseEndText-Regular",
        "uniqueFontIdentifier": "Unglish:LooseEndText-Regular:2.0",
        "version": "Version 2.0",
    })
    font.setupOS2(version=4, sTypoAscender=840, sTypoDescender=-260, usWinAscent=1020,
                  usWinDescent=280, sxHeight=415, sCapHeight=695, fsSelection=0xC0)
    font.setupPost()
    font.setupFvar([("DRAW", -100, 0, 100, "Drawing")], [])
    font.setupStat([{"tag": "DRAW", "name": "Drawing"}])
    font.setupGvar({
        name: drawing_variations(name, glyph)
        for name, glyph in glyphs.items() if glyph.numberOfContours > 0 and name != ".notdef"
    })
    font.addOpenTypeFeatures(f"""
        @letters = [{' '.join(letters)}];
        @alternates = [{' '.join(alternates)}];
        feature calt {{
            sub @letters @letters' by @alternates;
            sub @letters [space hyphen] @letters' by @alternates;
        }} calt;
    """)
    font.font["head"].created = font.font["head"].modified = 3800000000
    font.font.recalcTimestamp = False
    font.font.flavor = "woff2"
    font.save(OUTPUT)


if __name__ == "__main__":
    build()
