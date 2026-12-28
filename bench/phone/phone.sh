#!/usr/bin/env bash
# An Android 15 phone on this computer, without a screen, for what a browser can't try: updates, notifications, Health Connect.
#   phone.sh setup    downloads it once (1 GB, about a minute; 6 GB of disk once used) into ~/android-phone
#   phone.sh start    starts it in the background and waits until it's up (4 to 8 minutes: there's no hardware help here)
#   phone.sh awake    waits until everything on it answers; its system can fall over and start again when the computer is busy
#   phone.sh apps     builds the helper apps (apps/) and puts them on it
#   phone.sh stop     turns it off
# The app's own page crashes on it (its browser needs a real processor), so the page is tested in bench/tests with a pretend
# phone, and this has the native side. test = runs inside the app's process and calls its classes; seed = writes Health Connect
# records as if by Samsung Health; screens and blocker = pretend settings screens. They come off with "phone.sh stop" and a new setup.
set -euo pipefail
cd "$(dirname "$0")"; P=${PHONE:-$HOME/android-phone}; export ANDROID_AVD_HOME=$P/avd ANDROID_SDK_ROOT=$P/sdk ANDROID_HOME=$P/sdk ANDROID_I_WANT_MY_TCG=yes
ADB=$P/sdk/platform-tools/adb; G=https://dl.google.com/android/repository
awake() { # 3 times in a row, 2 s apart, by the same system process: it can answer once and then fall over
  local n=0 was="" id
  for i in $(seq 1 ${1:-60}); do
    id=$(timeout 20 $ADB shell 'for s in package activity appops input notification jobscheduler window; do service check $s; done | grep -c ": found"; getprop sys.boot_completed; pidof system_server' 2>/dev/null | tr -d '\r' | tr '\n' ' ')
    case "$id" in "7 1 "[0-9]*) if [ "$id" = "$was" ]; then n=$((n + 1)); else n=1; fi ;; *) n=0 ;; esac; was=$id
    [ $n -ge 3 ] && return 0; sleep 2; done; return 1; }
case "${1:-}" in
awake) awake && echo awake || { echo "not answering: phone.sh stop, then start"; exit 1; } ;;
setup)
  [ -x $P/sdk/emulator/emulator ] && [ -f $P/avd/t35.ini ] && { echo "already there: $P"; exit; }
  mkdir -p $P/sdk/system-images/android-35/aosp_atd $P/sdk/platforms $P/avd/t35.avd; cd $P
  curl -sSfo e.zip $G/emulator-linux_x64-17302827.zip & curl -sSfo i.zip $G/sys-img/aosp_atd/x86_64-35_r01.zip & curl -sSfo p.zip $G/platform-tools-latest-linux.zip & wait
  unzip -q e.zip -d sdk; unzip -q p.zip -d sdk; unzip -q i.zip -d sdk/system-images/android-35/aosp_atd; rm e.zip i.zip p.zip
  printf 'avd.ini.encoding=UTF-8\npath=%s/avd/t35.avd\ntarget=android-35\n' "$P" > avd/t35.ini
  printf '%s\n' AvdId=t35 abi.type=x86_64 hw.cpu.arch=x86_64 hw.cpu.ncore=2 hw.ramSize=2560 hw.lcd.width=720 hw.lcd.height=1560 hw.lcd.density=280 image.sysdir.1=system-images/android-35/aosp_atd/x86_64/ tag.id=aosp_atd disk.dataPartition.size=6442450944 hw.keyboard=yes PlayStore.enabled=false > avd/t35.avd/config.ini
  echo "ready: phone.sh start" ;;
start)
  n=$(nproc); cores=$((n > 2 ? n - 2 : 0))-$((n - 1)) # the last two, at the lowest priority, so tests beside it aren't slowed much
  setsid nohup nice -n 19 taskset -c $cores $P/sdk/emulator/emulator -avd t35 -no-window -no-audio -no-boot-anim -no-snapshot -accel off -gpu swiftshader_indirect -no-metrics -qemu -cpu Haswell > $P/log.txt 2>&1 < /dev/null &
  # Android kills its own system when it's slow to answer, and here it always is: ten times the patience. Read at the start, so the
  # first time it's set as early as it can be and Android starts over; from then on it's in the file.
  for i in $(seq 1 100); do [ -n "$(timeout 15 $ADB shell getprop ro.build.version.sdk 2>/dev/null | tr -d '\r')" ] && break; sleep 3; done
  if [ "$(timeout 15 $ADB shell getprop ro.hw_timeout_multiplier | tr -d '\r')" != 10 ]; then timeout 60 $ADB root > /dev/null; sleep 3; timeout 60 $ADB wait-for-device
    timeout 60 $ADB shell 'echo ro.hw_timeout_multiplier=10 > /data/local.prop; chmod 600 /data/local.prop; setprop ro.hw_timeout_multiplier 10; stop; sleep 1; start'; fi
  awake 200 && { echo up; exit; }
  echo "not up after 10 minutes: $P/log.txt"; exit 1 ;;
apps)
  O=$P/apps; mkdir -p $O; BT=${ANDROID_SDK:-$HOME/android-sdk}/build-tools/35.0.0; AJ=${ANDROID_SDK:-$HOME/android-sdk}/platforms/android-35/android.jar; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
  [ -f ~/.android/debug.keystore ] || { mkdir -p ~/.android; keytool -genkeypair -keystore ~/.android/debug.keystore -storepass android -keypass android -alias androiddebugkey -keyalg RSA -validity 9999 -dname CN=debug 2>/dev/null; } # for these four and test builds only, never the app's own
  [ "${2:-}" = nophone ] || awake || { echo "phone.sh start first"; exit 1; }
  for n in test seed screens blocker; do rm -rf $O/$n; mkdir -p $O/$n/c; $BT/aapt2 link -o $O/$n/x.apk -I $AJ --manifest apps/$n/AndroidManifest.xml
    javac -nowarn --release 17 -d $O/$n/c -cp $AJ $(find apps/$n/src -name '*.java') 2> $O/$n/log || { cat $O/$n/log; echo "$n didn't build"; exit 1; }
    $BT/d8 --lib $AJ --min-api 30 --output $O/$n $(find $O/$n/c -name '*.class'); (cd $O/$n && zip -q x.apk classes.dex); $BT/zipalign -f 4 $O/$n/x.apk $O/$n.apk; $BT/apksigner sign --ks ~/.android/debug.keystore --ks-pass pass:android $O/$n.apk
    [ "${2:-}" = nophone ] || echo "$n: $(timeout 60 $ADB install -r -g $O/$n.apk 2>&1 | tail -1)"; done ;;
stop) timeout 20 $ADB emu kill ;;
*) sed -n 2,10p "$0" ;;
esac
