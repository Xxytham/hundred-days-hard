#!/usr/bin/env bash
# Every check of the app, three at a time, about 8 minutes: bash bench/tests/run.sh [only these, e.g. '^(t2|k1) ']
# Results and pictures go to $OUT (a folder of its own in the system's temporary place by default).
#   t     the main screens and paths (coach, crossing off, days, History, leaving, typing numbers, the race, a workout)
#   t2    logging, planning, goals, settings, one thing after another
#   k     every screen in many situations: does everything fit, is anything past the edge or too small to tap
#   quick, hold, tick, fin   push-ups on the fly, a hold in the log, the widget's ticks, finishing a workout
#   days  every number the day sheet can show fits
#   tabs  the bottom tabs bring a place back as it was left      data   a day lived in two versions saves the same
#   find  finding an exercise with the keyboard up, automatic tasks put back, what counts as not shared
#   gym    swapping by equipment, the ready-made workouts, supersets, cardio by hand (v1.33)      auto   sleep, steps and protein as a strip, tasks dragged into order, cheering a workout
#   words  the owner's rules for words, on every screen (what's new has to pass; words.json is what was there before)
#   moves, log, touch, acts, more   the counters, the workout log, and every button answering, in depth
#   note, blocker, upd, turn   the note on Now, notifications' settings, updates and Auto Blocker, a new version without an install
#   shove  past your best: the strain is the clock, the blow comes with the count, the light never does a push-up, a set and a hold all the way
#   hands, pause   push-ups with the phone left on the floor: sets, rests, what goes wrong; and made-up people doing them, for the timing
#   feel  every tap answers in the hand, push-ups are counted in silence, the four sounds
#   end   the end of a round: every length, left halfway, skipped, Back, once only and again
#   polish  what was put right in v1.22, frame by frame: nothing jumps, blinks or gives a moment away; a tap hits what was pressed
#   late, day  yesterday's row in the morning; small things a whole day in the app turned up
#   odd  40 odd days, and whatever can be pressed pressed at random
#   goals, fore   goals with a number: setting them, why there's no date, the two moments, the other phone, old data; and the sums
#   board   the leaderboard's screen: what's new beat by beat, days, kinds and a finger, every size, the end of the week
#   points   the points of v1.31: effort, growth, the best 4, when they start, and the animation about it (which has to go on 2027-01-08)
#   keys   every box you can type in stands above the keyboard, and stays there while the page is drawn again
#   year   Happy New Year (once, January 1 to 3, never over something else) and the limited themes: who gets one, and that it stays
#   lay    the phone on the bench during a workout: what's next fills the screen, picked up it's logged, and a hand isn't a bench
#   enter  the keyboard's own key in every box: on to the next one, or the keyboard goes away; a new box is tried by itself
#   widget   what the widget lists and how it goes into every size, and the evening's bar (pictures: bench/phone/widget.sh, notes.sh; ticking in the reminder: remind.sh)
#   mate, lock   training together: two phones, the points, what goes wrong; and the phone's own lock against the page's
#   pair, trio, party, saved, keep (in bench/)   two phones and the server, three of them, whole parties, and trying to lose data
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
turn turn.mjs
tabs tabs.mjs
days days.mjs
find find.mjs
feel1 feel.mjs tones,browse,log
feel2 feel.mjs push,held
feel3 feel.mjs test
pair ../pair.mjs
trio1 ../trio.mjs join,once
trio2 ../trio.mjs evil
trio3 ../trio.mjs quiet
trio6 ../trio.mjs late
trio4 ../trio.mjs back,old
trio5 ../trio.mjs live,far
end end.mjs
goals1 goals.mjs set,states
goals2 goals.mjs moments,rounds
goals3 goals.mjs pair,old
goals4 goals.mjs keep,found
goals5 goals.mjs fit
fore fore.mjs
board1 board.mjs beats
board2 board.mjs once,wait
board3 board.mjs hands,calm,pages
board4 board.mjs fits
board5 board.mjs end
board6 board.mjs left
board7 board.mjs light
board8 board.mjs tasks
bnew1 board.mjs light --new
bnew2 board.mjs beats,once,wait --new
bnew3 board.mjs fits --new
best best.mjs
keys keys.mjs
enter enter.mjs
lay1 lay.mjs sense,log,odd
lay2 lay.mjs pair,push,small
lay3 lay.mjs not
reps reps.mjs
year1 year.mjs when,end,small
year2 year.mjs theme,foil,old
restore restore.mjs
finds1 finds.mjs midnight,back,boxes,past,setup,late,wrote,tapped
finds2 finds.mjs half,reps,finish,first,start,weigh,twice,titles,monday
late late.mjs
day1 day.mjs chips,past,strip
day2 day.mjs home,back,finish
day3 day.mjs names
odd odd.mjs 40
points1 points.mjs sums
land points.mjs land
points2 points.mjs agree
points3 points.mjs shown,pages
points4 points.mjs home
walk1 points.mjs walk
walk2 points.mjs walks
once once.mjs
edge edge.mjs
burn burn.mjs
passed passed.mjs
widget widget.mjs
mate1 mate.mjs together
mate2 mate.mjs rules
mate3 mate.mjs trouble
mate4 mate.mjs gaps,twice
mate5 mate.mjs digits
mate6 mate.mjs second
mate7 mate.mjs manners
lock lock.mjs
party1 ../party.mjs two,evil
party2 ../party.mjs three,gone
party3 ../party.mjs hasty,early,ghost
party4 ../party.mjs far
party5 ../party.mjs calls
saved ../saved.mjs
keep1 ../keep.mjs counted,tabs,test,settings,full
keep2 ../keep.mjs monday,late,copy
gym1 gym.mjs swap,pair
gym2 gym.mjs ready
gym3 gym.mjs cardio
gym4 gym.mjs found
auto auto.mjs
words words.mjs
swallow swallow.mjs
hands1 hands.mjs three,slow,late,early
hands2 hands.mjs hand,away,lock,extra
hands3 hands.mjs weight,fresh,best,small,calm,web
hands4 hands.mjs brush,warm,rests,pad,ten,midnight
pause ../count/pause.mjs 150
polish polish.mjs
shove shove.mjs
ways moves/ways.mjs
d10 moves/d10.mjs
stall moves/stall.mjs
play moves/play.mjs a,d 2,3
flow log/flow.mjs
win log/win.mjs
rest log/rest.mjs
bar3 log/bar3.mjs
live log/live.mjs
touch touch.mjs
acts acts.mjs
more more/act.mjs
L
one() { n=$1; shift; t0=$(date +%s); timeout 300 node "$@" > "$OUT/$n.txt" 2>&1; echo "$n $? $(($(date +%s) - t0))s: $(tail -n 1 "$OUT/$n.txt" | cut -c1-140)"; }
export -f one; want=${1:-.}
grep -E "$want" "$OUT/list" | xargs -P 3 -L 1 bash -c 'one "$@"' _
echo "--- what went wrong:"; for n in $(grep -E "$want" "$OUT/list" | cut -d' ' -f1); do grep -h -E '^(BAD|FAIL|bad)' "$OUT/$n.txt" | sed "s/^/$n: /"; done | head -60
