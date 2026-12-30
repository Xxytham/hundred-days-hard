#!/usr/bin/env python3
"""Turns app.html (written as a Claude artifact page) into a standalone document.

Usage: wrap_page.py <out.html> [--pwa <build>]
Swaps Google Fonts for the bundled copies (the files in fonts/ next to the output) and leaves out comments and
indentation.
Without --pwa (the Android app) the script goes into its own file, app.js next to the output: read from there, it's
compiled on another thread while the page is still being laid out, which opens the app about a fifth sooner.
With --pwa it stays in the page, so an update is always one whole file, and it gets the home-screen app tags, the
build number (seconds since 1970, how sw.js tells a newer page from an older one) and the offline service worker.
What's new in this version goes in too, from CHANGELOG.md; the Android app also gets it as news.json, for its notification, and
page.json: which version this page is, and the Android side it needs.
"""
import json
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


def slim_glsl(t):
    """The shaders: no comments, no indentation. A shader has no strings, so // always starts a comment."""
    lines = [re.sub(r"\s*//.*", "", l).strip() for l in t.split("\n")]
    return "\n".join(l for l in lines if l) + "\n"


def news(root):
    """This version's section of CHANGELOG.md: {v, name, about, list}. The heading is "## v1.13 · The Party update: pass the
    phone around", the same words GitHub's release gets. old = the three before it, for a phone that skipped them."""
    v = re.search(r"^name=(.+)$", open(root + "/android/VERSION").read(), re.M)[1].strip()
    all_ = re.findall(r"^## v(\S+)", open(root + "/CHANGELOG.md").read(), re.M)
    at = all_.index(v) if v in all_ else len(all_)
    old = [{k: o[k] for k in ("v", "name", "list")} for o in (section(root, x) for x in all_[at + 1:at + 4])]
    return {**section(root, v), "old": old}


def note(l):
    """A line of the list: "Moved Weigh in above food <!-- It was under your tasks | now -->". Between the marks, for the page after an
    update and nowhere else: what that means, and where in the app it is (PLACES in app.html). Without them only the text."""
    m = re.fullmatch(r"(.*?)\s*(?:<!--\s*(.*?)\s*(?:\|\s*(\w+)\s*)?-->)?\s*", re.sub(r"\*\*|`", "", l))
    if m[3]:
        assert re.search(r"\n    " + m[3] + r": \{ go:", open(__file__.rsplit("/tools/", 1)[0] + "/app.html").read()), "no such place in the app: " + m[3]
    return [m[1], m[2] or "", m[3] or ""] if m[2] else m[1]


def section(root, v):
    m = re.search(r"^## v" + re.escape(v) + r"(?: · ([^\n]*))?\n(.*?)(?=^## |\Z)", open(root + "/CHANGELOG.md").read(), re.S | re.M)
    if not m:
        return {"v": v, "name": "", "about": "", "list": []}
    t = re.fullmatch(r"([A-Z0-9][^:\s]*(?: [^:\s]+){0,4}): (.+)", m[1] or "")
    lines = [note(l[2:]) for l in m[2].split("\n") if l.startswith("- ")]
    return {"v": v, "name": t[1] if t else "", "about": (t[2] if t else m[1] or ""), "list": lines}


out = sys.argv[1]
pwa = "--pwa" in sys.argv
build = sys.argv[sys.argv.index("--pwa") + 1] if pwa else ""
root = __file__.rsplit("/tools/", 1)[0]
src = open(root + "/app.html").read()
new = news(root)
app_news = {k: x for k, x in new.items() if k != "old"}  # its notification only needs this version's
src, n = re.subn(r"const NEWS = null;", lambda m: "const NEWS = " + json.dumps(new, ensure_ascii=False).replace("</", "<\\/").replace("`", "'") + ";", src)
assert n == 1, "const NEWS = null; is gone from app.html"
src = re.sub(r'<link rel="preconnect"[^>]*>\n', "", src)
fonts = "<style>" + open(root + "/android/assets/fonts.css").read().strip() + "</style>"
src = re.sub(r'<link rel="stylesheet" href="https://fonts.googleapis.com[^"]*">', lambda m: fonts, src)
# app.html is: a small theme script, the styles, the markup, then the app's one big script
start, css, body, js, rest = re.fullmatch(r"(.*\n<style>)(.*?)(</style>.*\n<script>\n)(.*?)(</script>\s*)", src, re.S).groups()
css, js = slim_css(css), slim_js(js)
# The celebrations (window.FX) are two blocks of their own before it: their shaders as text, then their script
body = re.sub(r'(<script type="x-shader/x-fragment" id="fx-glsl">\n)(.*?)(</script>\n<script>)(.*?)(</script>)',
              lambda m: m[1] + slim_glsl(m[2]) + m[3] + slim_js(m[4]) + m[5], body, flags=re.S)
if not pwa:
    open(os.path.join(os.path.dirname(out), "app.js"), "w").write(js)
    json.dump(app_news, open(os.path.join(os.path.dirname(out), "news.json"), "w"), ensure_ascii=False)
    ver = dict(re.findall(r"^(\w+)=(.+)$", open(root + "/android/VERSION").read(), re.M))
    # What a phone goes by to take this page in without an install (Page.java): it needs at least the Android side of "native"
    json.dump({"v": ver["name"].strip(), "code": int(ver["code"]), "native": int(ver.get("native", ver["code"]))}, open(os.path.join(os.path.dirname(out), "page.json"), "w"))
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
    # The build is in sw.js's address too: Safari doesn't always notice on its own that the file has changed. An app left
    # open for days also asks for a newer page when it comes back on screen, once an hour at most.
    tail = ('<script>if("serviceWorker" in navigator){addEventListener("load",function(){'
            'navigator.serviceWorker.register("sw.js?v=' + build + '").catch(function(){});});'
            '(function(){var at=Date.now();document.addEventListener("visibilitychange",function(){'
            'var c=navigator.serviceWorker.controller;if(document.hidden||!c||Date.now()-at<36e5)return;at=Date.now();c.postMessage("refresh");});})();}</script>')
open(out, "w").write(head + src + tail + "</body></html>")
