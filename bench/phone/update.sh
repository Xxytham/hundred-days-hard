#!/usr/bin/env bash
# The app updating itself, on the simulator (phone.sh setup, start and apps first). Run it after any change to Update.java,
# UpdateJob.java, UpdateReceiver.java or Stop.java: a version that can't update itself leaves everyone behind.
#   update.sh build   two test versions signed alike: this one, and a pretend 99.0 from the same code (about 2 minutes, wants the SDK)
#   update.sh run     a normal update, one cut off halfway, one that comes mid-workout, a tapped one, what can stop it, the screens
#                     that put it right, and those that won't open (about 6 minutes). Every line says ok or BAD.
set -uo pipefail
cd "$(dirname "$0")"; R=$(cd ../.. && pwd); P=${PHONE:-$HOME/android-phone}; A=$P/sdk/platform-tools/adb; W=$P/update; APP=app.hundreddayshard; bad=0
if [ "${1:-}" = build ]; then
  set -e; rm -rf $W; mkdir -p $W/b; (cd $R && TEST=1 android/build.sh | tail -1 && cp android/100-days-hard-v$(sed -n 's/^name=//p' android/VERSION)-TEST.apk $W/a.apk)
  cp -r $R/android $R/tools $R/app.html $R/CHANGELOG.md $W/b/; rm -f $W/b/android/*.apk; printf 'code=9900\nname=99.0\n' > $W/b/android/VERSION
  sed -i '0,/^# Changelog$/s//# Changelog\n\n## v99.0 · The Pretend update: only for testing\n- One: the first thing.\n/' $W/b/CHANGELOG.md; (cd $W/b && TEST=1 android/build.sh | tail -1 && cp android/100-days-hard-v99.0-TEST.apk $W/b.apk); sed -n 's/^name=//p' $R/android/VERSION > $W/v; exit
fi
a() { timeout 90 $A "$@"; }; ins() { a shell "am instrument -w $* tt.t/tt.T" 2>&1 | sed 's/INSTRUMENTATION_RESULT: //' | grep -av "^INSTR"; }
ver() { a shell "dumpsys package $APP" 2>/dev/null | grep -am1 versionName | sed 's/.*=//' | tr -d ' \r'; }; note() { a shell 'dumpsys notification --noredact' 2>/dev/null | grep -a -A45 "pkg=$APP" | grep -a "android.title=" | head -1 | sed 's/.*String (\(.*\))/\1/' | tr -d '\r'; }
ok() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "BAD  $1: $2, not $3"; bad=1; fi; }; has() { case "$2" in *"$3"*) echo "ok   $1";; *) echo "BAD  $1: $2"; bad=1;; esac; }
job() { a shell "input keyevent KEYCODE_SLEEP; am start -n $APP/.PrivacyActivity >/dev/null; sleep 2; input keyevent KEYCODE_HOME; sleep 1; input keyevent KEYCODE_SLEEP; sleep 1; cmd jobscheduler run -f $APP 103" > $W/job.txt 2>&1; }
till() { for i in $(seq 1 15); do [ "$($1)" = "$2" ] && break; sleep 3; done; $1; }
# "Install unknown apps", on or off. A phone that has just started forgets it again, and then there's rightly nothing to install: asked until it has said so three times
may() { local n=0; for i in $(seq 1 30); do case "$(a shell "appops get $APP REQUEST_INSTALL_PACKAGES" 2>&1)" in *": $1"*) n=$((n + 1)); [ $n -ge 3 ] && return 0;; *) n=0; a shell "appops set $APP REQUEST_INSTALL_PACKAGES $1" >/dev/null 2>&1;; esac; sleep 2; done; echo "BAD  the simulator won't keep \"Install unknown apps\": $1"; bad=1; }
fresh() { a uninstall $APP >/dev/null 2>&1; a install -g $W/a.apk >/dev/null 2>&1; may ${1:-allow}; a shell "input keyevent KEYCODE_SLEEP"; }
[ -f $W/b.apk ] || { echo "update.sh build first"; exit 1; }
./phone.sh awake || exit 1; sys() { a shell pidof system_server | tr -d '\r'; }; was=$(sys); a shell pm list packages 2>/dev/null | grep -q "tt.t" || { echo "phone.sh apps first"; exit 1; }
a push $W/b.apk /data/local/tmp/b.apk >/dev/null; a shell chmod 644 /data/local/tmp/b.apk; now=$(ver); V=$(cat $W/v 2>/dev/null || sed -n 's/^name=//p' $R/android/VERSION); fresh
B='{"app":"100-days-hard","days":{"2026-12-28":{"kcal":2000}}}' # whole and readable, or the app rightly won't update: no copy of everything, no update
x=$(ins -e do gets -e how bad,500,half,noparts); has "a damaged download is thrown away" "$x" "1 bad=Stopped file"; has "GitHub down" "$x" "HTTP 500"; has "cut off halfway: kept" "$x" ".apk.part"; has "and carried on" "$x" "4 noparts=got 99.0.apk"
ins -e do bridge2 -e backup "'$B'" -e wait 1500 >/dev/null; has "a workout going" "$(ins -e do live -e till 90)" "free=false"; job; has "the install is lined up" "$(cat $W/job.txt)" "Running job"; sleep 6; ok "mid-workout it waits" "$(ver)" "$V"
has "the workout's over" "$(ins -e do live -e till -1)" "free=true"; has "a party's on" "$(ins -e do set -e kv hold=$(( ($(a shell date +%s | tr -d '\r') + 3600) * 1000 )) >/dev/null; ins -e do says)" "free=false"; job; sleep 5; ok "and it waits for that" "$(ver)" "$V"
a shell 'rm -f /sdcard/Download/100\ Days\ Hard/*before-update*' >/dev/null 2>&1; ins -e do set -e kv hold=1000000 >/dev/null; job; ok "then it goes in without a tap" "$(till ver 99.0)" 99.0; ok "and says so" "$(till note 'The Pretend update is in')" "The Pretend update is in"; has "everything was copied first" "$(a shell "cat \"\$(ls -t /sdcard/Download/100\ Days\ Hard/*before-update* | head -1)\"")" '"kcal":2000'
fresh; ins -e do gets -e how whole >/dev/null; ins -e do halfput >/dev/null; ok "broken off while it's written: the old one stays" "$(ver)" "$V"; job; ok "and the next time it's in" "$(till ver 99.0)" 99.0
# Left with an update here (v1.21): nothing while the screen is on, then in by itself soon after it's off
fresh; ins -e do gets -e how whole >/dev/null; a shell "input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard; input keyevent KEYCODE_HOME" >/dev/null; ins -e do call -e m left >/dev/null; sleep 85; ok "just left, the screen still on: it waits" "$(ver)" "$V"
a shell "input keyevent KEYCODE_SLEEP"; t0=$(date +%s); for i in $(seq 1 100); do [ "$(ver)" = 99.0 ] && break; sleep 3; done; ok "locked: it goes in by itself ($(( $(date +%s) - t0 )) s later)" "$(ver)" 99.0
fresh; a shell "input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard; am start -n $APP/.PrivacyActivity" >/dev/null; sleep 4; (a shell "am instrument --no-restart -w -e do bridge2 -e now whole -e before '$B' -e wait 14000 tt.t/tt.T" >/dev/null 2>&1 &); ok "by a tap, no prompt" "$(till ver 99.0)" 99.0
fresh deny; has "not allowed to install: says so" "$(ins -e do bridge2 -e now whole -e wait 4000)" '"who":"allow"'
# The phone allows no installs from outside the stores and doesn't say who wants that; Auto Blocker is there, and can't be read (v1.25: it was blamed while off)
a shell su 0 pm set-user-restriction no_install_unknown_sources 1 >/dev/null; x=$(ins -e do bridge2 -e now whole -e wait 4000); has "nobody blamed for what the phone won't say" "$x" '"who":"barred"'; has "and what there was to go by" "$x" '"code":"1-010'; case "$x" in *"Auto Blocker stopped"*) echo "BAD  Auto Blocker blamed"; bad=1;; esac; a shell su 0 pm set-user-restriction no_install_unknown_sources 0 >/dev/null
fresh; ins -e do gets -e how whole >/dev/null; x=$(ins -e do went -e a "'3|INSTALL_FAILED_VERIFICATION_FAILURE|;2||com.samsung.android.rampart;6|INSTALL_FAILED_INSUFFICIENT_STORAGE|;1||;-1||'"); has "Auto Blocker only as a maybe" "$x" "Auto Blocker may have stopped"; has "Play Protect named" "$x" "Play Protect stopped the update"; has "Auto Blocker named" "$x" "Auto Blocker stopped the update"; has "no room" "$x" "No room for the update"; has "Android wants a tap" "$x" "[Install]"
has "and it isn't tried again" "$(a shell cmd jobscheduler run -f $APP 103 2>&1)" "Could not find job"
a shell "input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard" >/dev/null; x=$(ins -e do bridge2 -e open "'blocker,protect,allow,barred,room,blocker!'"); for w in blocker protect allow barred room 'blocker!'; do has "opens a screen for $w" "$x" "open $w=true"; done
a uninstall fake.set >/dev/null; a uninstall com.samsung.android.rampart >/dev/null; x=$(ins -e do bridge2 -e open "'protect,room!'"); has "a screen that won't open says so" "$x" "open protect=false"; a install -r $P/apps/screens.apk >/dev/null 2>&1; a install -r $P/apps/blocker.apk >/dev/null 2>&1
[ "$(sys)" = "$was" ] || { echo "The phone fell over and started again on the way, so none of this counts: run it again with nothing else going"; exit 2; }
[ $bad = 0 ] && echo "All good" || echo "something's BAD"; exit $bad
