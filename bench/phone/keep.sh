#!/usr/bin/env bash
# The copies of the backup (Keep.java) on the simulator (phone.sh start and apps, update.sh build, first): the three from before a restore,
# and the one in a place far away that's slow to hand it out again (tt.Far plays Drive). About 2 minutes; every line says ok or BAD.
set -uo pipefail
cd "$(dirname "$0")"; P=${PHONE:-$HOME/android-phone}; A=$P/sdk/platform-tools/adb; APP=app.hundreddayshard; bad=0; a() { timeout 170 $A "$@"; }
is() { if grep -aqF "$2" <<< "$x"; then echo "ok   $1"; else echo "BAD  $1: $(grep -a "^${2%%=*}=\|^error" <<< "$x" | head -3)"; bad=1; fi; }
./phone.sh awake || exit 1; a uninstall $APP >/dev/null 2>&1; a install -g $P/update/a.apk >/dev/null 2>&1; a shell am compat disable FILTER_APPLICATION_QUERY $APP >/dev/null 2>&1 # the app may see the pretend Drive
x=$(a shell "am instrument -w -e do keep tt.t/tt.T" 2>&1 | sed 's/INSTRUMENTATION_RESULT: //')
is "four restores in a row: the first copy is still there" "three=true true true true [one][two two][4]"; is "one that's a week old makes way" "old=five two two"
is "a place that has it at once" "far0=true at true err false try false again false"; is "one that takes 4 seconds: waited for" "far4=true at true err false try false again false"
is "one that takes longer: not called failed, and seen the next time" "far25=true at false err false try true again false later true at true try false"
is "one that never has it: that's said, but only after a second look" "never=err false then true"; is "a place that's gone is said at once" "gone=err true"
[ $bad = 0 ] && echo "All good"; exit $bad
