#!/usr/bin/env bash
# After pushing a new android/VERSION: waits for the release, then checks the APK is signed with the owner's key, is the right
# version and opens from its own files, and that the web app is new. About 3 minutes; run it in the background.
set -uo pipefail
cd "$(dirname "$0")/.."; V=$(sed -n 's/^name=//p' android/VERSION); C=$(sed -n 's/^code=//p' android/VERSION); REPO=Xxytham/hundred-days-hard; D=$(mktemp -d); trap 'rm -rf "$D"' EXIT; bad=0
KEY=${KEY_SHA:-9851d428}; BT=${ANDROID_SDK:-$HOME/android-sdk}/build-tools/35.0.0
ok() { if [ "$2" = 1 ]; then echo "ok   $1"; else echo "BAD  $1"; bad=1; fi; }
for i in $(seq 1 40); do ID=$(gh api repos/$REPO/releases/tags/v$V --jq '.assets[]|select(.name=="100-days-hard-v'$V'.apk")|.id' 2>/dev/null); case "$ID" in ""|*[!0-9]*) ID= ;; *) break;; esac; sleep 15; done  # "not found" comes as text, too
[ -n "${ID:-}" ] || { echo "BAD  no release v$V after 10 minutes: ask the owner to look at the Actions tab"; exit 1; }
gh api repos/$REPO/releases/tags/v$V --jq .name; gh api -H "Accept: application/octet-stream" repos/$REPO/releases/assets/$ID > $D/a.apk
S=$($BT/apksigner verify --print-certs $D/a.apk 2>/dev/null | grep -m1 "SHA-256" | sed 's/.*: //'); case "$S" in $KEY*fb26b) ok "signed with the owner's key" 1;; *) ok "signed with the owner's key ($S)" 0;; esac
ok "version $V ($C)" "$($BT/aapt2 dump badging $D/a.apk 2>/dev/null | head -1 | grep -c "versionCode='$C' versionName='$V'")"
unzip -q $D/a.apk 'assets/*' -d $D/x; ok "phones know how to take it in ($(cat $D/x/assets/page.json 2>/dev/null))" "$(grep -c "\"code\": $C, \"native\": $(sed -n 's/^native=//p' android/VERSION)}" $D/x/assets/page.json 2>/dev/null)"; ok "opens from its own files" "$(node --input-type=module -e "
import { chromium } from '$PWD/bench/lib.mjs'; const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage(), e = []; p.on('pageerror', (x) => e.push(x)); await p.goto('file://$D/x/assets/index.html'); await p.waitForTimeout(900); console.log(!e.length && (await p.innerText('#main')).length > 20 ? 1 : 0); await b.close();" 2>/dev/null | tail -1)"
W=0; for i in $(seq 1 20); do curl -s "https://xxytham.github.io/hundred-days-hard/?t=$i$RANDOM" > $D/web.html; grep -qF "const NEWS = {\"v\": \"$V\"" $D/web.html && { W=1; break; }; sleep 15; done; ok "the web app is $V" $W
[ $bad = 0 ] && echo "All good"; exit $bad
