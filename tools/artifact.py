#!/usr/bin/env python3
"""The page for the Claude artifact: dist/artifact/index.html, for publish_files (as index.html). app.html alone has no
doctype; the first line is the one the live page has. See CLAUDE.md, Shipping a change."""
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIRST = ("<!doctype html><html><head><meta charset=utf8><meta name=viewport content=\"width=device-width,initial-scale=1,viewport-fit=cover\">"
         "<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}"
         "html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}"
         "img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>")
os.makedirs(root + "/dist/artifact", exist_ok=True)
open(root + "/dist/artifact/index.html", "w", encoding="utf8").write(FIRST + "\n" + open(root + "/app.html", encoding="utf8").read() + "\n</body></html>\n")
print("dist/artifact/index.html")
