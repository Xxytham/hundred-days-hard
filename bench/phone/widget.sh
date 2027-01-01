#!/usr/bin/env bash
# Pictures of the widget as a home screen draws it, at every size, in every theme and text size (phone.sh start and apps, and the app on it, first):
#   widget.sh <a new folder> [sizes, "358x195,170x122"] [themes, "onyx,light,dark,ny27"] [text sizes, "1,1.3,2"] [cases, "three,many"; wcase() in apps/test]
# What's cut short, too tall for its place or over the margin is listed after them.
set -uo pipefail
cd "$(dirname "$0")"; P=${PHONE:-$HOME/android-phone}; A=$P/sdk/platform-tools/adb; APP=app.hundreddayshard; O=${1:?a folder}; mkdir -p "$O"
timeout 580 $A shell "am instrument -w -e do widgets -e sizes ${2:-358x195,358x122,170x122,170x195,265x195,358x265,358x400,450x195} -e themes ${3:-onyx} -e texts ${4:-1.3} -e cases ${5:-three} tt.t/tt.T" 2>&1 | sed 's/INSTRUMENTATION_RESULT: //' | grep -av "^INSTR" > "$O/says.txt"
timeout 120 $A pull /sdcard/Android/data/$APP/files/w/. "$O" >/dev/null 2>&1; cat "$O/says.txt"; echo "$(ls "$O"/*.png 2>/dev/null | wc -l) pictures in $O"
