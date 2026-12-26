"""Build the Yuletide companion from single-pen SVG paths (100 units per em).

Optional artwork tools: fonttools==4.59.2 skia-pathops==0.8.0.post2 brotli==1.1.0
Run python3 scripts/yule-font/build.py only when changing the artwork.
"""
from pathlib import Path
from unicodedata import normalize

import pathops
from fontTools import agl
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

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


def outline(drawing, width, accent):
    # The stroke source stays editable. Browsers need filled, closed contours.
    path = pathops.Path()
    parse_path(drawing, path.getPen())
    if accent:
        above = 0 if accent == "\u0327" else path.bounds[3]
        pen = TransformPen(path.getPen(), (1, 0, 0, 1, width / 2, above))
        parse_path(ACCENTS[accent], pen)
    path.stroke(PEN, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    path.convertConicsToQuads(0.06)
    path.simplify(clockwise=True)
    pen = TTGlyphPen(None)
    path.draw(TransformPen(Cu2QuPen(pen, 0.7), (SCALE, 0, 0, SCALE, 0, 0)))
    return pen.glyph()


def build():
    strokes = {" ": (29, "")}
    for line in (HERE / "strokes.txt").read_text(encoding="utf-8").splitlines():
        char, width, drawing = line.split(maxsplit=2)
        strokes[char] = (int(width), drawing)

    glyphs, metrics, cmap = {}, {}, {}

    def add(name, width, drawing, accent=None):
        glyph = outline(drawing, width, accent) if drawing else TTGlyphPen(None).glyph()
        glyphs[name] = glyph
        metrics[name] = (width * SCALE, min((x for x, _ in glyph.coordinates), default=0))

    add(".notdef", 51, "M9 0 L9 66 L42 66 L42 0 Z M9 0 L42 66")
    for char, (width, drawing) in strokes.items():
        name = agl.UV2AGL.get(ord(char), f"uni{ord(char):04X}")
        add(name, width, drawing)
        cmap[ord(char)] = name
    cmap[160] = "space"
    cmap[0x2011] = "hyphen"
    for code in range(192, 384):
        parts = normalize("NFD", chr(code))
        if len(parts) != 2 or parts[0] not in strokes or parts[1] not in ACCENTS:
            continue
        width, drawing = strokes[parts[0]]
        if parts[0] == "i":
            drawing = drawing.split(" M")[0]
        name = agl.UV2AGL.get(code, f"uni{code:04X}")
        add(name, width, drawing, parts[1])
        cmap[code] = name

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
        "uniqueFontIdentifier": "Unglish:LooseEndText-Regular:1.0",
        "version": "Version 1.0",
    })
    font.setupOS2(version=4, sTypoAscender=840, sTypoDescender=-260, usWinAscent=1020,
                  usWinDescent=280, sxHeight=495, sCapHeight=695, fsSelection=0xC0)
    font.setupPost()
    font.font["head"].created = font.font["head"].modified = 3800000000
    font.font.recalcTimestamp = False
    font.font.flavor = "woff2"
    font.save(OUTPUT)


if __name__ == "__main__":
    build()
