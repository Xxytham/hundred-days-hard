#!/usr/bin/env bash
# Builds the home-screen web app (used on iPhone) and the friends' download page into dist/web.
set -euo pipefail
cd "$(dirname "$0")/.."
VN=$(sed -n 's/^name=//p' android/VERSION)
BUILD=$(date +%s) # later builds have higher numbers, however the version is named
OUT=dist/web
rm -rf "$OUT"; mkdir -p "$OUT/icons" "$OUT/fonts" "$OUT/get"
python3 tools/wrap_page.py "$OUT/index.html" --pwa "$BUILD"
cp android/assets/fonts.css "$OUT/fonts.css" # for the download page; the app has it inside
cp android/assets/fonts/* "$OUT/fonts/"
cp web/icons/* "$OUT/icons/"
cp web/manifest.webmanifest "$OUT/"
cp web/get/app.webp "$OUT/get/"
# The download page says which version it hands out, and has the code from the app's Share page for people on a computer
python3 - "$OUT/get/index.html" "$VN" <<'PY'
import re, sys
qr = re.search(r"const SHARE_QR = '(.*?)';", open("app.html", encoding="utf-8").read()).group(1)
page = open("web/get/index.html", encoding="utf-8").read().replace("__VERSION__", sys.argv[2]).replace("__QR__", qr)
open(sys.argv[1], "w", encoding="utf-8").write(page)
PY
FONTS=$(cd "$OUT" && ls fonts | sed 's#^#"fonts/#; s#$#"#' | paste -sd, -)
sed "s#__BUILD__#$BUILD#; s#__FONTS__#$FONTS#" web/sw.js > "$OUT/sw.js"
touch "$OUT/.nojekyll"
echo "Built $OUT (v$VN)"
