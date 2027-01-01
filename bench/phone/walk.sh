#!/usr/bin/env bash
# A walk measured by the watch and the phone at once comes over once (Once.java), with real Health Connect records (phone.sh setup,
# start and apps first). walk.sh [the app's APK, a TEST=1 build]. About 2 minutes. Every line says ok or BAD.
set -uo pipefail
cd "$(dirname "$0")"; R=$(cd ../.. && pwd); P=${PHONE:-$HOME/android-phone}; A=$P/sdk/platform-tools/adb; APP=app.hundreddayshard; bad=0; K=${1:-$R/android/100-days-hard-v$(sed -n 's/^name=//p' $R/android/VERSION)-TEST.apk}
a() { timeout 90 $A "$@"; }; ok() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "BAD  $1: $2, not $3"; bad=1; fi; }
./phone.sh awake || exit 1; a uninstall $APP >/dev/null 2>&1; a install -g "$K" | tail -1; a install -r -g $P/apps/seed.apk | tail -1; a install -r -g $P/apps/test.apk | tail -1 
a shell am instrument -w -e twice 1 com.sec.android.app.shealth/.Seed 2>&1 | grep -a "seeded\|error"
a shell am instrument -w -e do health -e runs 1:1 -e times 1 tt.t/tt.T 2>&1 | grep -a "days1\|error\|Error"
J=$(a shell "su 0 cat /data/data/$APP/cache/h1-1.json" 2>/dev/null); w=$(printf %s "$J" | python3 -c '
import json,sys
d=json.load(sys.stdin)["days"]; l=[s for x in d.values() for s in x.get("sessions",[]) if s.get("walk")]; print("; ".join(sorted({"%s miles, %s steps, %s kcal" % (s.get("miles"), s.get("steps"), s.get("kcal")) for s in l})) or "no walk"); print(len(l), "walks, started", sorted(s["start"] for s in l), file=sys.stderr)' 2>/tmp/walk.n); cat /tmp/walk.n
ok "every walk on it (one for each time this ran: Android keeps them), its miles, steps and calories once" "$w" "1.5 miles, 3400 steps, 170 kcal"; [ $bad = 0 ] && echo "All good"; exit $bad
