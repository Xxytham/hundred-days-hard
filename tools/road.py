#!/usr/bin/env python3
"""The numbers of the rest between sets of push-ups (ROAD in app.html): Schibsted Grotesk 900, painted long the way words are
on a road, because the phone lies flat on the floor and they're read from low down. The strokes that lie across get 1.8 times
as thick, what's between them takes the rest, so the curves stay the font's own. Prints the line for app.html.

pip install fonttools brotli && python3 tools/road.py"""
import os
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TALL, THICK, OUT = 4000, 1.8, 2000  # how tall, in the font's own units (a digit is 1440 to 1496 by itself); and in the app's
BARS = {  # where the strokes that lie across are, from the ground up
    "0": [(-28, 288), (1151, 1468)], "1": [(1100, 1440)], "2": [(0, 316), (1150, 1468)], "3": [(-28, 288), (622, 884), (1153, 1468)],
    "4": [(291, 607)], "5": [(-28, 289), (698, 967), (1124, 1440)], "6": [(-28, 270), (640, 918), (1169, 1467)], "7": [(1124, 1440)],
    "8": [(-28, 278), (631, 875), (1208, 1468)], "9": [(-27, 272), (502, 779), (1171, 1468)], "G": [(-27, 325), (498, 825), (1117, 1468)], "O": [(-28, 322), (1118, 1468)],
}


def glyph(gs, name, bars):
    pen = DecomposingRecordingPen(gs)
    gs[name].draw(pen)
    ys = [p[1] for _, a in pen.value for p in a]
    xs = [p[0] for _, a in pen.value for p in a]
    lo, hi, left = min(ys), max(ys), min(xs)
    parts, y = [], lo
    for a, b in bars:
        a, b = max(a, lo), min(b, hi)
        if a > y:
            parts.append((y, a, 0))
        parts.append((a, b, 1))
        y = b
    if y < hi:
        parts.append((y, hi, 0))
    free = (TALL - sum((b - a) * THICK for a, b, k in parts if k)) / sum(b - a for a, b, k in parts if not k)

    def up(v):
        o = 0
        for a, b, k in parts:
            f = THICK if k else free
            if v <= b:
                return o + (v - a) * f
            o += (b - a) * f
        return o

    s = OUT / TALL
    at = lambda p: ((p[0] - left) * s, OUT - up(p[1]) * s)
    n = lambda p: "%d %d" % (round(p[0]), round(p[1]))
    d = ""
    for op, a in pen.value:
        if op == "moveTo":
            d += "M" + n(at(a[0]))
        elif op == "lineTo":
            d += "L" + n(at(a[0]))
        elif op == "qCurveTo":
            q = [at(p) for p in a]
            for i in range(len(q) - 1):
                e = q[-1] if i == len(q) - 2 else ((q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2)
                d += "Q" + n(q[i]) + " " + n(e)
        elif op == "closePath":
            d += "Z"
    return round((max(xs) - left) * s), d


font = instantiateVariableFont(TTFont(os.path.join(HERE, "android/assets/fonts/SchibstedGrotesk-latin.woff2")), {"wght": 900})
gs, cmap = font.getGlyphSet(), font.getBestCmap()
print("const ROAD = { " + ", ".join('"%s": [%d, "%s"]' % ((c,) + glyph(gs, cmap[ord(c)], b)) for c, b in BARS.items()) + " };")
