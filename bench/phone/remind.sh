#!/usr/bin/env bash
# The evening's reminder ticked with the app closed (built, and off until the page says "nt": docs/android.md), on the simulator (phone.sh start and apps, and the app on it, first): in it, twice in one go, taken back,
# from the widget while it's up, one from yesterday, the last one, after midnight (the simulator's clock is turned a day on, and back), and what's kept for
# the app (bench/tests/tick.mjs has the app's side). About half a minute.
set -uo pipefail
cd "$(dirname "$0")"; P=${PHONE:-$HOME/android-phone}; A=$P/sdk/platform-tools/adb; APP=app.hundreddayshard; bad=0; F=/sdcard/Android/data/$APP/files/w/turn; O=$(mktemp)
timeout 20 $A shell "rm -f $F" >/dev/null 2>&1; timeout 200 $A shell "am force-stop $APP; am instrument -w -e do remind tt.t/tt.T" > "$O" 2>&1 & run=$!
for i in $(seq 1 90); do case "$(timeout 20 $A shell "ls $F" 2>&1)" in "$F"*) timeout 20 $A shell "su 0 date @$(( $(date +%s) + 86400 ))" >/dev/null 2>&1; break;; esac; kill -0 $run 2>/dev/null || break; sleep 1; done
wait $run; timeout 20 $A shell "su 0 date @$(date +%s)" >/dev/null 2>&1; x=$(sed 's/INSTRUMENTATION_RESULT: //' "$O" | tr -d '\r'); rm -f "$O"
ok() { case "$(echo "$x" | grep -a "^$1=")" in "$1=$2") echo "ok   $1";; *) echo "BAD  $1, not $2: $(echo "$x" | grep -a "^$1=")"; bad=1;; esac; }
ok "0 off, as it ships" "8 tasks left | kept  | done 0 | points 143 | widget 0 of 8 done | nothing to tick"
ok "1 it comes" "8 tasks left | kept  | done 0 | points 143 | widget 0 of 8 done"
ok "2 ticked in it" "7 tasks left | kept read | done 1 | points 144 | widget 1 of 8 done"
ok "3 tapped twice in one go" "6 tasks left | kept read,c | done 2 | points 145 | widget 2 of 8 done"
ok "4 taken back" "7 tasks left | kept read | done 1 | points 144 | widget 1 of 8 done"
ok "5 ticked in the widget" "6 tasks left | kept read,noalcohol | done 2 | points 145 | widget 2 of 8 done"
ok "6 yesterday's, tapped today" "6 tasks left | kept read,noalcohol | done 2 | points 145 | widget 2 of 8 done"
ok "7 only what fills by itself" "4 tasks left | kept read,noalcohol,c,water | done 4 | points 148 | widget 4 of 8 done"
ok "8 and that's done too" "gone | kept read,noalcohol,c,water | done 8 | points 153 | widget 8 of 8 done"
ok "turned" "true"
ok "9 the day has turned" "gone | kept  | done 0 | points 143 | widget 0 of 8 done"
ok "10 a widget from the day before" "kept  | done 0 | points 143 | widget 0 of 8 done"
ok "row Steps" "none"
echo "$x" | grep -a "^error" ; [ $bad = 0 ] && echo "All good" || echo "$x"; exit $bad
