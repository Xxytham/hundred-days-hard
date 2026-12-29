#!/usr/bin/env bash
# Training together and cheers while the app is closed (Duo.java, Live.java), on the simulator (phone.sh setup, start and apps, then
# update.sh build, first). The server is played on the phone. About a minute; every line says ok or BAD.
set -uo pipefail
cd "$(dirname "$0")"; P=${PHONE:-$HOME/android-phone}; A=$P/sdk/platform-tools/adb; APP=app.hundreddayshard; bad=0
a() { timeout 90 $A "$@"; }; ins() { a shell "am instrument -w $* tt.t/tt.T" 2>&1 | sed 's/INSTRUMENTATION_RESULT: //' | grep -av "^INSTR"; }
has() { case "$2" in *"$3"*) echo "ok   $1";; *) echo "BAD  $1: $(echo "$2" | head -c 1500)"; bad=1;; esac; }; hasnt() { case "$2" in *"$3"*) echo "BAD  $1: $(echo "$2" | head -c 1500)"; bad=1;; *) echo "ok   $1";; esac; }
./phone.sh awake || exit 1; [ "${1:-}" = keep ] || { a uninstall $APP >/dev/null 2>&1; a install -g $P/update/a.apk >/dev/null 2>&1; }; o=$((15 - 10#$(date -u +%H))); [ $o -gt 14 ] && o=14; a shell "cmd alarm set-timezone Etc/GMT$([ $o -ge 0 ] && echo "-$o" || echo "+$((-o))"); input keyevent KEYCODE_SLEEP" >/dev/null 2>&1; sleep 2 # about three in the afternoon there, whatever it is here: at night it says nothing
x=$(ins -e do mate); has "a set logged on the lock screen is kept" "$x" '"n":"Bench press"'; has "and goes across at once" "$x" 'sent /live={'; has "as part of the workout" "$x" '"x":[["Bench press","lb",[[145,8,0]]]]'; has "with what's next" "$x" '"nx":["Bench press",145,8,"lb"]'
has "how far they are stands above the next set" "$x" "above 10=Dad, 3 sets"; has "their cheer is a notification" "$x" "Dad cheered"; has "the week's cheer too, looked for in the background" "$x" "Bench press"; has "once" "$x" "again=false"; has "the key isn't where Android backs up" "$x" "backed up=falsefalse"; has "and gone once you've parted" "$x" "gone=true"; hasnt "nothing broke" "$x" "bad="
x=$(ins -e do mate -e how off); has "no connection: the set is still logged" "$x" '"n":"Bench press"'; hasnt "and nothing made up" "$x" "Dad, "; hasnt "nor broken" "$x" "error="
x=$(ins -e do mate -e how forged); hasnt "locked with another key: ignored" "$x" "Dad, 3"
ins -e do pics >/dev/null; [ -n "${OUT:-}" ] && mkdir -p "$OUT" && for i in 0 1; do a pull /sdcard/Android/data/$APP/files/p/n3$i.png "$OUT/cheer-$i.png" >/dev/null 2>&1; done
[ $bad = 0 ] && echo "All good" || echo "something's BAD"; exit $bad
