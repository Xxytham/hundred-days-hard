"""Draws the app icon in the "Cross it off" design: a sheet of a tear-off day calendar with its binding strip on top,
"100" printed in Bodoni Moda (weight 900, its sturdy text cut), one rising stroke of red marker through it,
and the block of page edges underneath.

With an edition's name after the usual three, the launcher icon is that one instead: "ny27" (New Year 2027), the same sheet in midnight
blue with "20" over "27" in silver foil. Everything else it writes stays as it is. To take an edition off again, run it without the name.

Writes:
  drawable/ic_app.xml          adaptive icon foreground
  drawable/ic_app_bg.xml       its background, the paper
  drawable/ic_app_mono.xml     single colour, for themed icons (Android 13+)
  drawable/ic_stat.xml         notification icon (the same single colour shape, filling 24dp)
  drawable/ic_splash.xml       launch screen: a small whole sheet hanging on the wall (light)
  drawable-night/ic_splash.xml the same in dark mode (the room goes dark, the paper stays paper)
  font/bodoni.ttf              Bodoni Moda 900, digits, letters and a name's marks, for the widget's and notifications' figures (widgets can't
                               use web fonts, so Widget.java draws them as pictures with this file)
  <preview>.svg                preview of the icon in a circle, a rounded square and themed
  <preview>-icon.svg           the full-bleed square icon (rendered to PNG for web/icons/)

Usage: python3 tools/make_icon.py android/assets/fonts/BodoniModa-latin.woff2 android/res preview.svg [ny27]
(needs fonttools and brotli: pip install fonttools brotli)"""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FONT, OUT_RES, OUT_SVG = sys.argv[1], sys.argv[2], sys.argv[3]
EDITION = sys.argv[4] if len(sys.argv) > 4 else ""
if EDITION not in ("", "ny27"): sys.exit("No edition called " + EDITION)

# The design's tokens (DESIGN.md)
PAPER, PAPER_DARK = "#FFFFFF", "#DCD8CF"
INK, BIND = "#121212", "#1A1A1A"
EDGE, EDGE_DARK = "#E3E1DC", "#A9A49A"
RED = "#D4202C"
EDGE_ICON = "#CFCCC5"  # the page edges a shade darker than on screen, so they survive at icon size

font = instancer.instantiateVariableFont(TTFont(FONT, recalcTimestamp=False), {"wght": 900, "opsz": 11})
GS, CMAP, CAP = font.getGlyphSet(), font.getBestCmap(), font["OS/2"].sCapHeight


def text_path(txt, cx, cy, cap_h, track=-0.02, under=""):
    """Outline of txt with its cap height centred on (cx, cy). under: it starts where that, centred there, would."""
    s = cap_h / CAP
    names = [CMAP[ord(ch)] for ch in txt]
    upm = font["head"].unitsPerEm
    width = sum(GS[CMAP[ord(ch)]].width for ch in under or txt) + track * upm * (len(under or txt) - 1)
    pen = SVGPathPen(GS)
    x = cx - width * s / 2
    for n in names:
        GS[n].draw(TransformPen(pen, (s, 0, 0, -s, x, cy + cap_h / 2)))
        x += (GS[n].width + track * upm) * s
    return pen.getCommands()


def rect(x, y, w, h):
    return f"M{x:.2f},{y:.2f} h{w:.2f} v{h:.2f} h{-w:.2f} Z"


def mark(x1, y1, x2, y2):
    """The red marker stroke, the same rising curve as the app's .xmark (M1 60 Q46 52 99 41 in a 100 box)."""
    qx, qy = x1 + (x2 - x1) * 0.455, y1 + (y2 - y1) * 0.42
    return f"M{x1:.2f},{y1:.2f} Q{qx:.2f},{qy:.2f} {x2:.2f},{y2:.2f}"


# ---------- the launcher icon: the whole icon is the sheet, so any mask shape crops it cleanly ----------
# Adaptive icons are 108 x 108; a launcher shows the middle 72 (18..90) and keeps the middle 66 safe.
NUM = text_path("100", 54, 56, 21)
icon = [
    dict(d=rect(0, 0, 108, 33), fill=BIND),                      # binding strip
    dict(d=rect(0, 33, 108, 1.2), fill="#000000", alpha=0.18),   # its shadow on the paper
    dict(d=NUM, fill=INK),
    dict(d=mark(34, 63.5, 76, 48), stroke=RED, sw=4.6, cap=True, alpha=0.9),
] + [dict(d=rect(0, y, 108, 0.9), fill=EDGE_ICON) for y in (79.0, 81.6, 84.2, 86.8, 89.4)]  # block of page edges

# One colour can't show red over ink, so the themed icon keeps the binding and the number and leaves out the stroke.
mono = [dict(d=rect(0, 18, 108, 15) + " " + NUM, fill="#FFFFFF")]
usual, ground = mono, PAPER

# ---------- New Year 2027: the limited theme's midnight blue and silver (app.html, "ny27") ----------
if EDITION == "ny27":
    ground = NIGHT = "#121B3D"  # the theme's own #0A1022 is nearly black at the size of an icon
    FOIL = [(0, "#8E97AE"), (0.25, "#F7F8FC"), (0.5, "#C9D3EA"), (0.75, "#F3E9EF"), (1, "#CFE3EE")]
    TWO = text_path("20", 54, 44.6, 20.6) + " " + text_path("27", 54, 69.2, 20.6, under="20")
    icon = [
        dict(d=rect(0, 0, 108, 29), fill="#2C3A6B"),                    # the binding, lighter than the sheet here: on a black home screen it still has its shape
        dict(d=rect(0, 28.1, 108, 0.9), fill="#8E97AE"),                # a thread of silver along it
        dict(d=TWO, foil=FOIL, line=(36, 36, 74, 78)),                  # the light runs across it from the top left
    ] + [dict(d=rect(0, y, 108, 0.9), fill="#3A4980") for y in (82.6, 85.2, 87.8)]
    mono = [dict(d=rect(0, 18, 108, 11) + " " + TWO, fill="#FFFFFF")]


# ---------- the launch screen: a small whole sheet on the wall (the system shows the middle 72 in a circle) ----------
def splash(paper, edge):
    x, w, top, bind, paper_h = 32, 44, 26, 7, 46
    num = text_path("100", 54, top + bind + paper_h / 2 + 0.5, 12.5)
    out = [dict(d=rect(x, top + bind + paper_h + 1.4 * i + 0.4, w, 0.9), fill=edge) for i in range(4)]
    out += [
        dict(d=rect(x, top + bind, w, paper_h), fill=paper),
        dict(d=rect(x - 1, top, w + 2, bind), fill=BIND),
        dict(d=num, fill=INK),
        dict(d=mark(x + 8, top + bind + paper_h * 0.63, x + w - 8, top + bind + paper_h * 0.38), stroke=RED, sw=3.4, cap=True, alpha=0.9),
    ]
    return out


def vector(layers, size=108, scale=1.0, note="the app icon"):
    out = ['<?xml version="1.0" encoding="utf-8"?>',
           f'<!-- Generated by tools/make_icon.py: {note}. Edit the script, not this file. -->',
           '<vector xmlns:android="http://schemas.android.com/apk/res/android"' + (' xmlns:aapt="http://schemas.android.com/aapt"' if any("foil" in a for a in layers) else ""),
           f'    android:width="{size}dp" android:height="{size}dp" android:viewportWidth="108" android:viewportHeight="108">']
    if scale != 1:
        out.append(f'    <group android:pivotX="54" android:pivotY="54" android:scaleX="{scale}" android:scaleY="{scale}">')
    for a in layers:
        attrs = f'android:pathData="{a["d"]}"'
        if "foil" in a:
            x1, y1, x2, y2 = a["line"]
            out += [f'    <path {attrs}>', '        <aapt:attr name="android:fillColor">',
                    f'            <gradient android:type="linear" android:startX="{x1}" android:startY="{y1}" android:endX="{x2}" android:endY="{y2}">']
            out += [f'                <item android:offset="{o}" android:color="{col}"/>' for o, col in a["foil"]]
            out += ["            </gradient>", "        </aapt:attr>", "    </path>"]
            continue
        if "fill" in a:
            attrs += f' android:fillColor="{a["fill"]}"'
            if "alpha" in a: attrs += f' android:fillAlpha="{a["alpha"]}"'
        if "stroke" in a:
            attrs += f' android:strokeColor="{a["stroke"]}" android:strokeWidth="{a["sw"]}"'
            if a.get("cap"): attrs += ' android:strokeLineCap="round"'
            if "alpha" in a: attrs += f' android:strokeAlpha="{a["alpha"]}"'
        out.append(f'    <path {attrs}/>')
    if scale != 1: out.append("    </group>")
    out.append("</vector>\n")
    return "\n".join(out)


def svg(layers, bg=None):
    s = [f'<rect width="108" height="108" fill="{bg}"/>'] if bg else []
    for a in layers:
        if "foil" in a:
            x1, y1, x2, y2 = a["line"]
            s.append(f'<linearGradient id="foil" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">' + "".join(f'<stop offset="{o}" stop-color="{col}"/>' for o, col in a["foil"])
                     + f'</linearGradient><path d="{a["d"]}" fill="url(#foil)"/>')
        elif "stroke" in a:
            s.append(f'<path d="{a["d"]}" fill="none" stroke="{a["stroke"]}" stroke-width="{a["sw"]}"'
                     f'{" stroke-linecap=\"round\"" if a.get("cap") else ""} stroke-opacity="{a.get("alpha", 1)}"/>')
        else:
            s.append(f'<path d="{a["d"]}" fill="{a["fill"]}" fill-opacity="{a.get("alpha", 1)}"/>')
    return "".join(s)


os.makedirs(OUT_RES + "/drawable-night", exist_ok=True)
open(OUT_RES + "/drawable/ic_app.xml", "w").write(vector(icon, note="New Year 2027, a midnight sheet with 20 27 in silver" if EDITION else "a day calendar sheet, 100 crossed off"))
open(OUT_RES + "/drawable/ic_app_bg.xml", "w").write(vector([dict(d=rect(0, 0, 108, 108), fill=ground)], note="the paper the app icon is printed on"))
open(OUT_RES + "/drawable/ic_app_mono.xml", "w").write(vector(mono, note="single colour icon for themed icons"))
open(OUT_RES + "/drawable/ic_stat.xml", "w").write(vector(usual, 24, 1.45, "notification icon"))
open(OUT_RES + "/drawable/ic_splash.xml", "w").write(vector(splash(PAPER, EDGE), note="launch screen sheet, light"))
open(OUT_RES + "/drawable-night/ic_splash.xml", "w").write(vector(splash(PAPER_DARK, EDGE_DARK), note="launch screen sheet, dark"))

open(OUT_SVG, "w").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 456 108" width="1824" height="432">'
    f'<clipPath id="m1"><circle cx="54" cy="54" r="36"/></clipPath><g clip-path="url(#m1)">{svg(icon, ground)}</g>'
    f'<g transform="translate(116,0)"><clipPath id="m2"><rect x="18" y="18" width="72" height="72" rx="20"/></clipPath><g clip-path="url(#m2)">{svg(icon, ground)}</g></g>'
    f'<g transform="translate(232,0)"><clipPath id="m3"><circle cx="54" cy="54" r="36"/></clipPath><g clip-path="url(#m3)">'
    + svg(mono, "#DCE7D5").replace('"#FFFFFF"', '"#2F4A2A"') + "</g></g>"
    f'<g transform="translate(348,0)"><rect width="108" height="108" fill="#F4F4F2"/>{svg(splash(PAPER, EDGE))}</g></svg>')
open(OUT_SVG.replace(".svg", "-icon.svg"), "w").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72" width="512" height="512">' + svg(icon, ground) + "</svg>")
# The widget's and the notifications' figures and words: the same instance, cut down to what they print
from fontTools import subset
fig = instancer.instantiateVariableFont(TTFont(FONT, recalcTimestamp=False), {"wght": 900, "opsz": 11})
sub = subset.Subsetter(subset.Options())
sub.populate(text="0123456789,. ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-\u2013'\u2019&+!?:/")
sub.subset(fig)
fig.flavor = None
os.makedirs(OUT_RES + "/font", exist_ok=True)
fig.save(OUT_RES + "/font/bodoni.ttf")
print("ok")
