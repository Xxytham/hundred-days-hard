#!/usr/bin/env python3
"""Turns app.html (written as a Claude artifact page) into a standalone document.

Usage: wrap_page.py <out.html> [--pwa <version> <build>]
Swaps Google Fonts for the bundled copies (fonts.css next to the output) and leaves out comments and indentation.
Without --pwa (the Android app) the script goes into its own file, app.js next to the output: read from there, it's
compiled on another thread while the page is still being laid out, which opens the app about a fifth sooner.
With --pwa it stays in the page, so an update is always one whole file, and it gets the home-screen app tags, the
build number (seconds since 1970, how sw.js tells a newer page from an older one) and the offline service worker.
"""
import os
import re
import sys


def slim_css(css):
    """Without comments and indentation. Strings and url() are kept as they are."""
    def drop(m):
        if m.group(1):
            return m.group(1)
        around = css[m.start() - 1:m.start()] + css[m.end():m.end() + 1]
        return "" if re.search(r"\s", around) else " "
    css = re.sub(r"""("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^"')]*\))|/\*.*?\*/""", drop, css, flags=re.S)
    return "\n".join(l for l in (l.strip() for l in css.split("\n")) if l)


def slim_js(js):
    """Without comment lines and indentation; every other line stays as written, so nothing has to understand the code.
    That's safe as long as no string runs over a line end, which only a template literal (`) or a \\ at a line's end can
    do. The app has neither. If one turns up, the script is left alone."""
    lines = [l.strip() for l in js.split("\n")]
    lines = [l for l in lines if l and not (l.startswith("//") and "*/" not in l)]
    for l in lines:
        # A ` inside a regex's [...] or a plain string is only a character
        if l.endswith("\\") or "`" in re.sub(r"""\[[^\]]*\]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'""", "", l):
            print("wrap_page.py: script not slimmed, because of: " + l[:100], file=sys.stderr)
            return js
    return "\n".join(lines)


out = sys.argv[1]
pwa = "--pwa" in sys.argv
version, build = sys.argv[sys.argv.index("--pwa") + 1:][:2] if pwa else ("", "")
root = __file__.rsplit("/tools/", 1)[0]
src = open(root + "/app.html").read()
src = re.sub(r'<link rel="preconnect"[^>]*>\n', "", src)
src = re.sub(r'<link rel="stylesheet" href="https://fonts.googleapis.com[^"]*">', '<link rel="stylesheet" href="fonts.css">', src)
# app.html is: a small theme script, the styles, the markup, then the app's one big script
start, css, body, js, rest = re.fullmatch(r"(.*?<style>)(.*?)(</style>.*\n<script>\n)(.*?)(</script>\s*)", src, re.S).groups()
css, js = slim_css(css), slim_js(js)
if not pwa:
    open(os.path.join(os.path.dirname(out), "app.js"), "w").write(js)
    body, js = body[:-len("<script>\n")] + '<script src="app.js">', ""
src = start + css + body + js + rest
head = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">')
if pwa:
    head += ('<meta name="build" content="' + build + '">'
             '<link rel="manifest" href="manifest.webmanifest">'
             '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">'
             '<link rel="icon" href="icons/icon-192.png">'
             '<meta name="apple-mobile-web-app-capable" content="yes">'
             '<meta name="mobile-web-app-capable" content="yes">'
             '<meta name="apple-mobile-web-app-status-bar-style" content="default">'
             '<meta name="apple-mobile-web-app-title" content="100 Days Hard">')
head += ('<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
         'body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style>'
         '</head><body>')
tail = ""
if pwa:
    tail = ('<script>if("serviceWorker" in navigator){addEventListener("load",function(){'
            'navigator.serviceWorker.register("sw.js?v=' + version + '").catch(function(){});});}</script>')
open(out, "w").write(head + src + tail + "</body></html>")
