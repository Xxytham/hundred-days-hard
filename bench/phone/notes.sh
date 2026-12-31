#!/usr/bin/env bash
# Pictures of every notification, closed and opened, as Android draws them: light and dark, normal, 130% and 200% text (phone.sh start and apps,
# and the app on it, first). About 1 minute for each way the phone is set.
#   notes.sh <folder> [ways, "d1 l1 d1.3 l1.3 d2 l2"] [only these, "passed,goal"] [dp wide, 380]
set -uo pipefail
cd "$(dirname "$0")"; P=${PHONE:-$HOME/android-phone}; A=$P/sdk/platform-tools/adb; APP=app.hundreddayshard; O=${1:?a folder}; mkdir -p "$O"; bad=0
a() { timeout 400 $A "$@"; }
a shell "rm -rf /sdcard/Android/data/$APP/files/p"
for w in ${2:-d1 l1 d1.3 l1.3 d2 l2}; do
  a shell "cmd uimode night $([ ${w:0:1} = d ] && echo yes || echo no); settings put system font_scale ${w:1}" >/dev/null 2>&1; sleep 2
  a shell "am force-stop $APP; am instrument -w -e do notes -e w ${4:-380} ${3:+-e only $3} tt.t/tt.T" 2>&1 | sed 's/INSTRUMENTATION_RESULT: //' | grep -a "^note\|^h=\|^bad\|^error\|^	at" > "$O/$w.txt"
  if grep -qa "^bad\|^error" "$O/$w.txt"; then bad=1; grep -a -A4 "^bad\|^error" "$O/$w.txt" | head -20; fi
  [ -n "$(grep -a '^h=' "$O/$w.txt")" ] || { echo "BAD  $w: nothing came back"; bad=1; }
done
a pull /sdcard/Android/data/$APP/files/p/. "$O" >/dev/null 2>&1; a shell "cmd uimode night no; settings put system font_scale 1.0" >/dev/null 2>&1
[ $bad = 0 ] && echo "ok   $(ls "$O"/*.png | wc -l) pictures in $O"; exit $bad
