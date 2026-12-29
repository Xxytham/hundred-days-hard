# The next update

v1.22 (code 137), New Leaderboard, is out. **v1.23 (code 138), The Swap update, is built and tested on `main`, and not released: it waits for the owner's yes.** After it comes v1.24, code 139.

## Ready: v1.23, waiting for the owner's yes

Everything's in `app.html` on `main`, the whole of `bench/tests/run.sh` passed. It also has the one fix v1.22 needs: reps the phone counts for an exercise that has never been done wait behind a weight question, and are lost if the app closes there. To release: this section into `CHANGELOG.md`, `android/VERSION` to 138 and 1.23, `node bench/shot.mjs`, then the usual steps in `CLAUDE.md`.

```
## v1.23 · The Swap update: another exercise in its place
- Machine taken? Tap ⋯, Swap.
- Same workout as last time: Start is on the first page.
- Going heavier? The next sets take the new weight.
- A warm-up and three sets fit over the number pad. Nothing jumps or gets cut off.
- Points for a task show once, right by your score.
- Leaderboard: tap a day and see only that day.
- Sunday night counts in full, workouts past midnight too.
- Fixed: reps the phone counted for a brand new exercise weren't always logged.
```

## Waiting

- **v1.22 on real phones** (only they can show it, so ask when they've used it):
  - **Your line, brighter than white.** Ahead on the Leaderboard, does the red line glow brighter than anything else on the screen? It's the same trick that was seen working on the owner's phone in v1.0.3 (an HDR picture, and the window's HDR colours), but never tried for a line. Without it there's the glow everybody gets.
  - **Push-ups with the phone on the floor, in a workout:** does a set end when it should, and never too soon? 8 seconds without a push-up for most, 3.5 plus 2.2 times their own rhythm, up to 20. Can they read the rest from where they stand? Timed on made-up people only.
  - **A third person**, with a real third phone: everyone on v1.22, on the same Wi-Fi, together. The owner has to say who.
  - Does what's happened really play each time there's something new, and is it too much or too little?
- **Decided for them in v1.22, theirs to change.** Level scores: both won. Leaving only takes out the one who leaves, and past weeks stay. The heavy pads, the big bar and the belt are gone. Swiping along the chart goes back in the week. A push-up within 8 seconds after a set ended still counts for that set. A new lift asks its weight before it's logged at 0. The Leaderboard tells each thing once; the line above the chart tells it again.
- **Decided for them in v1.23 (not out yet), theirs to change.** A swap is for today only; next time's picks are what was really done. A heavier (or lighter) set carries on only to sets that were at the same weight last time, so 150, 160, 170 stays a ladder. The plan has no Back any more: the groups on top and the phone's own Back do it. Logging food says nothing extra; the bar and the number do.
- **The fitness test's red and green slabs:** somebody seeing the app fresh found them out of place next to the new Leaderboard (they had called red with green "christmassy" there). Left as it is; ask.
- **Day 100, the big one** (from going over every screen, 2026-12-29; drawn as a page to play, `design/mockups/day100/`): the 100 you've just crossed off breaks into a hundred squares, and they land one by one in the order the days were lived, then what the round came to. It only matters by the day a round ends, so it needs the owner's go before then.
- **The leaderboard's look, second round:** the owner said "after a bit we'll improve the design, make it look nice for the moment."
- **Google's own phone backup** (`android:allowBackup="true"`) can take the app's storage along, the key of the head to head with it, to the owner's own Google account. It's also what brings their history back on a new phone, so it isn't switched off without asking. The app's own backups never hold that key.
- **The Forecast on real phones** (what only they can show, so ask): do the dates look right for what they've really logged; does "days sooner" come too often or never; how do both moments feel in the hand; do the two of them see each other's goals once both have v1.21? A backup from the phone would let a chat check the dates against real training (offered 2026-12-28, not sent yet).
- **Updates by themselves:** **v1.22 is the first to go in about a minute after the phone is locked**. Did it, and did the notification say so? With Auto Blocker on, what does the app say, and which screen opens? (Neither could be tried on a real Samsung.)
- **v1.20 for real** (2026-12-28: "I'll test it for real in the app"): two of them lifting at once (does the bar come within a minute, do the sets follow within seconds?), a set logged on the lock screen while the other trains, a cheer with the app closed (up to an hour), how the end feels in the hand.
- **The new points start by themselves on the Monday after both phones have v1.20.** Until then the Leaderboard says "Food counts from Monday", or "Food counts once … updates".
- **Decided for them, theirs to change.** v1.20: past the calorie range later in the day, food's 5 points are 2 again; two workouts in a day count as one for the points, the better one; cardio alone is 3; Train together is on for both until switched off. v1.21: a body weight goal shows the other one only what's left to go; goals from before v1.21 stay private until they're changed; "days sooner" only when a date is the earliest it has ever been.
- **The owner decides:** registering with Google before 2027, or Android will refuse updates from outside the stores. Free for up to 50 phones (`docs/updates.md`).
- **Words the test still lets through** (`bench/tests/words.json`), to shorten with the next change to those screens, then `UPDATE=1 node bench/tests/words.mjs`: "Open the switch" (what stops an update), "Lay the phone down", "Where does the phone go?", "Shows the time", "Scan to get the app", "Finish every task to cross a day off", and three long explanations behind a ?.

## Starting the chat for the next one

Only when the owner says they're ready, and says what they want. Until then this is a list. The home chat plans and starts chats; it builds nothing itself. It can plan the next update while one is being built, but that one's chat starts only once the one before it is out. A plan made there goes along under "Settled so far", but the new chat still says what it's going to do and waits for a go of its own (the owner: "have it confirm what its going to do, so I can catch anything"). Push `NEXT.md` first: the new chat starts from what's on `main`.

`create_session` with `source_url` https://github.com/Xxytham/hundred-days-hard, `source_revision` and `outcome_branch` both `main`, no `environment_id` (it gets this one, with the server's key), and `effort` `xhigh` (the owner, 2026-12-28: v1.20 started in medium, "we can afford to use high or extra"); `get_session` shows whether it took. Title: `v1.24 ` and what it's about in one to three words ("v1.24 Rest timer"). Start every one from the same home chat: a chat started by a chat can only go 8 deep, and the home chat was 5th. Tell the owner its name, and archive nothing.

Fill in the prompt below. The owner's words go in whole and unedited. Nothing about their health data, their email or anyone's name.

```
You're making the next update of 100 Days Hard, v1.24.

WHAT THE OWNER WANTS (their words)
<everything they said about this update, word for word>

SETTLED SO FAR
<what was decided in the other chat, and why. Nothing yet? Take this part out.>

CONFIRM FIRST. Read up, then tell the owner in one short message what you're going to build, what you decided yourself, and anything that differs from what they said or saw, so they can catch it. Build nothing until they say go here.

Read CLAUDE.md first: how the owner works, and how an update ships. Then "Waiting" in NEXT.md (the rest of that file is for the chat that started you), and only the docs for what you're changing.

"Simple and direct" is about the words. The app itself should feel expensive and sophisticated, and do a lot.

It's finished when it's out, the owner knows what's new, and CLAUDE.md, DESIGN.md, docs/ and NEXT.md say what's true now, including anything the owner told you about how to work.
```
