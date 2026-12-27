#!/usr/bin/env bash
# Every check of the app, three at a time, about 6 minutes: bash bench/tests/run.sh [only these, e.g. '^(t2|k1) ']
# Results and pictures go to $OUT (a folder of its own in the system's temporary place by default).
#   t     the main screens and paths (coach, crossing off, days, History, leaving, typing numbers, the race, a workout)
#   t2    logging, planning, goals, settings, one thing after another
#   k     every screen in many situations: does everything fit, is anything past the edge or too small to tap
#   quick, hold, tick, fin   push-ups on the fly, a hold in the log, the widget's ticks, finishing a workout
#   tabs  the bottom tabs bring a place back as it was left      data   a day lived in two versions saves the same
#   note, blocker, upd   the note on Now, notifications' settings, updates and Auto Blocker
#   snd1, snd2   every sound by itself, and each at its moment
#   pair, party, saved (in bench/)   two phones and the server, whole parties, and trying to lose data
cd "$(dirname "$0")"; export OUT=${OUT:-${TMPDIR:-/tmp}/hdh-tests}; mkdir -p "$OUT"; export NODE_NO_WARNINGS=1
cat > "$OUT/list" <<L
t-num t.mjs numbers,cross
t-work t.mjs work
t-race t.mjs race
t-coach t.mjs coach,days
t-hist t.mjs hist,leave
t2 t2.mjs
k1 k.mjs onyx,big
k2 k.mjs huge,first
k3 k.mjs web,small
k4 k.mjs last,finish,long
k5 k.mjs calm,dark,kg
k6 k.mjs new1,nofood,noprotein
k7 k.mjs over,over1,rounds
k8 k.mjs ryan,build,notasks
quick1 quick.mjs light,web
quick2 quick.mjs onyx,small,mon
hold hold.mjs
fin fin.mjs
tick tick.mjs
upd upd.mjs
data data.mjs
note note.mjs
blocker blocker.mjs
tabs tabs.mjs
snd1 snd.mjs each,count
snd2 snd.mjs test,quiet
pair ../pair.mjs
party1 ../party.mjs two,evil
party2 ../party.mjs three,gone
party3 ../party.mjs hasty,early,ghost
saved ../saved.mjs
L
one() { n=$1; shift; t0=$(date +%s); timeout 300 node "$@" > "$OUT/$n.txt" 2>&1; echo "$n $? $(($(date +%s) - t0))s: $(tail -n 1 "$OUT/$n.txt" | cut -c1-140)"; }
export -f one; want=${1:-.}
grep -E "$want" "$OUT/list" | xargs -P 3 -L 1 bash -c 'one "$@"' _
echo "--- what went wrong:"; for n in $(grep -E "$want" "$OUT/list" | cut -d' ' -f1); do grep -h -E '^(BAD|FAIL|bad)' "$OUT/$n.txt" | sed "s/^/$n: /"; done | head -60
