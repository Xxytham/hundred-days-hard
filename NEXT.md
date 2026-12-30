# The next update

v1.30 (code 145), Quick Updates, is out (2026-12-30); v1.29, Red Edge, the same day. The next small one is v1.30.1, the next big one (the points for workouts) v1.31, code 146 either way.

## Waiting

- **Points for workouts by effort and growth, up to 300 a week** (2026-12-30, the owner, with v1.30's go: "make it so each workout gives the user points, maybe depending on how long, how high hr, or something that measures effort and growth especially. I also think the points should max out at whatever bowling maxes at. Lets plan this first, and organize so we get all these ideas into the app."). A perfect game of bowling is 300; a week can reach 135 now (tasks 70, workouts 20, new bests 10, food 35). Planned next, drawn, then the go. The phone already reads the heart rate of every workout since v1.30 (`docs/health.md`), so this can go in without an install.
  - **The plan** (drawn: `design/mockups/points/points.html`, https://claude.ai/artifact/AYK5s7M6YhmwntSkfWE2Zm): 300 = workouts 120 (up to 30 each, the best 4 count), tasks 70 (10 a day, as now), food 70 (10 a day on target, 4 for logging: twice what it is, so it keeps its weight), new bests 40 (10 each, up to 4). A workout: **15 for effort**, the minutes with the heart working (`bpm`, harder minutes count more) against your own usual for that kind of day; without a watch, time and the weight moved against your usual. **15 for growth**, lift by lift against last time: up a full share, level half; cardio the same with time and distance. Only ever your own numbers, never minus. Starts on a Monday, on all three phones at once; past weeks keep their scores.
  - Open: does a fifth workout really count for nothing (the best 4), and is 300 shown as a line on the chart.
- **v1.22 on real phones** (only they can show it, so ask when they've used it):
  - **Your line, brighter than white.** Ahead on the Leaderboard, does the red line glow brighter than anything else on the screen? It's the same trick that was seen working on the owner's phone in v1.0.3 (an HDR picture, and the window's HDR colours), but never tried for a line. Without it there's the glow everybody gets.
  - **Push-ups with the phone on the floor, in a workout:** does a set end when it should, and never too soon? 8 seconds without a push-up for most, 3.5 plus 2.2 times their own rhythm, up to 20. Can they read the rest from where they stand? Timed on made-up people only.
  - **A third person**, with a real third phone: everyone on v1.22, on the same Wi-Fi, together. The owner has to say who.
  - Does what's happened really play each time there's something new, and is it too much or too little?
- **Decided for them in v1.22, theirs to change.** Level scores: both won. Leaving only takes out the one who leaves, and past weeks stay. The heavy pads, the big bar and the belt are gone. Swiping along the chart goes back in the week. A push-up within 8 seconds after a set ended still counts for that set. A new lift asks its weight before it's logged at 0. The Leaderboard tells each thing once; the line above the chart tells it again.
- **Decided for them in v1.23, theirs to change.** A swap is for today only; next time's picks are what was really done. A heavier (or lighter) set carries on only to sets that were at the same weight last time, so 150, 160, 170 stays a ladder. The plan has no Back any more: the groups on top and the phone's own Back do it. Logging food says nothing extra; the bar and the number do.
- **The fitness test's red and green slabs:** somebody seeing the app fresh found them out of place next to the new Leaderboard (they had called red with green "christmassy" there). Left as it is; ask.
- **The red edge (v1.29), "for now".** The owner picked Edge out of six (`design/mockups/now/fill.html`, https://claude.ai/artifact/2DA66p99H8QwS1Td9EJiNM): the number, a hollow number, the whole sheet, the marker's line, the pages' edge, the number and the week. So ask after a while whether it stays. Decided for them: a past day shows how far it got, the pages never get thinner than 10 px, the row for logged food is gone, the widget keeps its squares.
- **The spotlight on the Leaderboard (v1.26, v1.27), decided for them, theirs to change.** It slams on once, then rolls; the numbers turn over as the light crosses from one day to the next. Likely final scores aren't on the chart on Sunday. Monday's page of who won stays as it was, narrower. The owner, on their phone: "Yep, it looks and feels good."
- **Another best to beat (v1.28), decided for them.** Push-ups only, not squats or sit-ups. It stays until it's beaten back up to the real one, or set back.
- **New tasks count from their day (v1.27), decided for them.** Adding one makes that day out of one more, so it's worth less until it's done. Dropping one without another in its place still changes the points only from Monday. Days from before the update keep their points.
- **The first update without an install** (v1.30 brought it, itself installed the old way): the next version that changes only the page is the first real one, on real phones. Did it go in by itself after the app was left, or in a second by a tap, with everything there? Was anybody asked anything? If a phone says a version "didn't start", see `docs/updates.md`, Without an install. If it works, tell the owner the real count of taps.
- **Decided for them in v1.30, theirs to change.** Closing the update page doesn't stop the update. A version that didn't start on a phone is left out there until the next one. Tapping a note goes to the thing itself, which lights up for a second (the drawing had it circled with everything else dark). Points with the app closed go out about once an hour, at night too.
- **A friend's phone that wouldn't take v1.24** (2026-12-29): its "Install unknown apps" switch was off, and the app blamed Auto Blocker. Since v1.25 it says so and opens the switch.
- **Day 100 (v1.24), decided for them, theirs to change.** The day under a finger is read at the top, not under the squares as drawn, since the hand covers the bottom. On the last day itself the key is Done; round 2 starts the day after. A last day still open the day after waits one day, so it can still be crossed off. It plays once by itself, then from the breakdown. How it feels in the hand and how smooth it is, only a real phone shows; anybody with a round that's over can play it.
  - Not asked for, only an idea: a picture of the finished hundred to send.
- **The leaderboard's look, second round:** the owner said "after a bit we'll improve the design, make it look nice for the moment."
- **Google's own phone backup** (`android:allowBackup="true"`) can take the app's storage along, the key of the head to head with it, to the owner's own Google account. It's also what brings their history back on a new phone, so it isn't switched off without asking. The app's own backups never hold that key.
- **The Forecast on real phones** (what only they can show, so ask): do the dates look right for what they've really logged; does "days sooner" come too often or never; how do both moments feel in the hand; do the two of them see each other's goals once both have v1.21? A backup from the phone would let a chat check the dates against real training (offered 2026-12-28, not sent yet).
- **Updates by themselves:** **v1.22 or v1.23 is the first to go in about a minute after the phone is locked**. Did it, and did the notification say so? With Auto Blocker on, what does the app say, and which screen opens? (Neither could be tried on a real Samsung.)
- **v1.20 for real** (2026-12-28: "I'll test it for real in the app"): two of them lifting at once (does the bar come within a minute, do the sets follow within seconds?), a set logged on the lock screen while the other trains, a cheer with the app closed (up to an hour), how the end feels in the hand.
- **The new points start by themselves on the Monday after both phones have v1.20.** Until then the Leaderboard says "Food counts from Monday", or "Food counts once … updates".
- **Decided for them, theirs to change.** v1.20: past the calorie range later in the day, food's 5 points are 2 again; two workouts in a day count as one for the points, the better one; cardio alone is 3; Train together is on for both until switched off. v1.21: a body weight goal shows the other one only what's left to go; goals from before v1.21 stay private until they're changed; "days sooner" only when a date is the earliest it has ever been.
- **The owner decides:** registering with Google before 2027, or Android will refuse updates from outside the stores. Free for up to 50 phones (`docs/updates.md`).
- **Words the test still lets through** (`bench/tests/words.json`), to shorten with the next change to those screens, then `UPDATE=1 node bench/tests/words.mjs`: "Lay the phone down", "Where does the phone go?", "Shows the time", "Scan to get the app", "Finish every task to cross a day off", and three long explanations behind a ?.

## Starting the chat for the next one

Only when the owner says they're ready, and says what they want. Until then this is a list. The home chat plans and starts chats; it builds nothing itself. It can plan the next update while one is being built, but that one's chat starts only once the one before it is out. A plan made there goes along under "Settled so far", but the new chat still says what it's going to do and waits for a go of its own (the owner: "have it confirm what its going to do, so I can catch anything"). Push `NEXT.md` first: the new chat starts from what's on `main`.

`create_session` with `source_url` https://github.com/Xxytham/hundred-days-hard, `source_revision` and `outcome_branch` both `main`, no `environment_id` (it gets this one, with the server's key), and `effort` `xhigh` (the owner, 2026-12-28: v1.20 started in medium, "we can afford to use high or extra"); `get_session` shows whether it took. Title: `v1.31 ` and what it's about in one to three words ("v1.30 Rest timer"). Start every one from the same home chat: a chat started by a chat can only go 8 deep, and the home chat was 5th. Tell the owner its name, and archive nothing.

Fill in the prompt below. The owner's words go in whole and unedited. Nothing about their health data, their email or anyone's name.

```
You're making the next update of 100 Days Hard, v1.31.

WHAT THE OWNER WANTS (their words)
<everything they said about this update, word for word>

SETTLED SO FAR
<what was decided in the other chat, and why. Nothing yet? Take this part out.>

CONFIRM FIRST. Read up, then tell the owner in one short message what you're going to build, what you decided yourself, and anything that differs from what they said or saw, so they can catch it. Build nothing until they say go here.

Read CLAUDE.md first: how the owner works, and how an update ships. Then "Waiting" in NEXT.md (the rest of that file is for the chat that started you), and only the docs for what you're changing.

"Simple and direct" is about the words. The app itself should feel expensive and sophisticated, and do a lot.

It's finished when it's out, the owner knows what's new, and CLAUDE.md, DESIGN.md, docs/ and NEXT.md say what's true now, including anything the owner told you about how to work.
```
