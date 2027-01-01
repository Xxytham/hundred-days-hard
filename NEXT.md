# The next update

v1.34 (code 150), New Year, is out (2027-01-01): the greeting and the first limited theme, page only. After v1.33.1 and v1.33, both 2026-12-31. The next one is v1.35, code 151, the Android side and the rest of what the owner asked for that night.

## Waiting

- **v1.34, New Year: the owner said go (2027-01-01, 00:45 Eastern: "Sounds good"), and went to bed.** Built in the home chat, as two updates: v1.34 (page only: the greeting and the limited theme), then v1.35 about 6 hours later (the Android side and the rest), because phones only look at the newest release and would skip the one without a scan. Looks are mine to choose. Not solid by morning: stays out. In their words:
  - "Let's do a happy new year update, have it tell you happy new year, and make a special limited theme, the first of a few, maybe an updated app icon for the first 3 days of the new year."
  - "change the pushups pr animations to something more modern and tactile and less 'casinoey'"
  - "make the workout and sets tracking truly touchless, no touches from when the user sets down the phone to when they pick it up, allow for picking up after a set to correct reps, but don't tell them they can do it, have it be intuitive."
  - "modifying the widget to be more useful and not push its items to the borders like the app leaves margins" (their picture: the scores on top run along the very edge, and the third name is cut although there's room)
  - "make it so the tasks left notification shows the tasks in a graphic instead of a primitive list with a space between each"
  - "what else can we fix, organize my ideas, and organize yourself so you can work into the night and use up this limit and the next one if needed, and do it efficiently."
  - About a bed of pins for the new best: "are you sure about that bed of pins direction? Imagine someone pushing close to failure, will this motivate them to keep going past their limit?" No. Instead a heavy block they shove up themselves: strain builds with how long the rep takes, so the hardest rep hits hardest, the best is a ceiling they break, and the next number is always in sight. Nothing random, no buzz or sound during the set.
  - Told them, and not objected to: weights can't be counted, so picking the phone up after a lift logs the set as planned, ready to correct. The 2027 icon stays until the next update that installs (an app that swaps its own icon may vanish from a Samsung home screen). The theme is kept by whoever opens the app by January 3. Hourly look for updates, opening straight into a version that's here, switches for Cheers and Updates.
- **The iPhone web app is still v1.33:** GitHub's deploy step failed for v1.33.1, twice (2026-12-31). It runs again on 2027-01-01 at 2:50 pm Eastern (a scheduled task of the home chat); a release before then brings it along. Android and the artifact are on v1.33.1.
- **v1.33 on real phones** (only they can show it, so ask when they've used it):
  - Updates that change only the page go in without the scan and without a restart, on the owner's phone too (2026-12-31: "the app hasn't even needed to restart, that is truly amazing"). One that changes the Android side still installs, and may still ask.
  - Next and Done on Samsung's keyboard (v1.33.1): does the key say the right one in every box, and do it? Tried in a browser, typing the way a phone does, and Android's own code says it hands the key over.
  - The strip on Now: calm enough, and is holding one to tick it by hand found? Do the ready-made workouts and their weights feel right at a real gym, does Swap offer what's really there, does the jump in a superset come at the right moment?
- **The points for home workouts (v1.33):** do they keep everybody close, week after week? Up to 20, 30 with a new best; three sets make one. Asked for by the owner for someone who trains less at a gym.
- **Decided for them in v1.33, theirs to change.** Three sets at home tick the workout task, for who has one workout a day. Sleep, steps and protein still count as tasks for the day and the points; Workout stays a row. A swapped lift gives its place back next time, unless swapped twice running. Weights go up 10 lb on leg machines and barbells, 5 lb on the rest, only for the ready-made lifts. A superset is found under a lift's ..., and stays for next time. Cardio by hand: Easy counts three quarters, Hard a third more, a walk from a mile or 20 minutes.
- **With the next change to the Android side** (it needs an install anyway): look for a new version every hour (`SyncJob` runs hourly already; now it's every 6), and open straight into a page that's here but not in yet (`Page.open()`), so it's in before the app is opened (the owner: "it should update before I even open the app").
- **The scan window:** closing it untouched, closing the app and tapping Update goes through on the owner's phone every time. It's Google's check: the app never does that by itself, nor says how (`docs/updates.md`; the owner asked why, and was told). For good it would take Google Play's private testing (up to 100 people; costs money and the owner's ID, health permissions not looked into): theirs to decide, if installs keep bothering.
- **v1.32 on real phones** (only they can show it, so ask when they've used it):
  - **It changes the Android side, so it goes in with one install and the scan** on all three. Pages alone go in by themselves again after it.
  - **Save to Drive every day:** does Android's window have Drive in its list, does the switch then say "Saved in Drive today at ...", and still the next day? Never tried with the real Drive. If it says "Not saved since", the message is honest and Send copy still works.
  - **Passed you, finished a workout, week ends tonight:** do they come (from the hourly check, so up to an hour late), too often or too seldom, how do they look in Samsung's frame and on the lock screen? Everybody has to be on v1.32 for the kind of workout to be in it.
  - The fire on the day's edge: subtle enough, smooth, and does the battery notice? The workout landing on the Leaderboard: in the hand and at the right speed?
- **Decided for them in v1.32, theirs to change.** Every notification is Android's own plain look; "you" is red in them; nobody passes you while you're on 0. **The home-screen widget keeps its calendar look** (asked, not answered). The fire grows with the days in a row, and a past day has none. Points come right after the sentence in the breakdown, before the figures. Start on the training sheet is on the day type done longest ago. A workout written down is worth at least the 8 of a ticked one. A copy from before a restore stays 7 days. Setup has No food as a choice. "Head to head" in Settings is called Leaderboard.
- **Found while going through the whole app for v1.32, too big for that night. Ideas, none of them asked for:**
  - A full list of exercises by muscle, so the search knows more than the common ones, and a page for each: how it's done.
  - Joining two lifts already in the plan, not only in the log.
  - After two weeks away: carry on, or start again from day 1. In the morning, one row for what yesterday still misses.
  - Weeks from before v1.31 in Past weeks went to 135, not 300, and look like bad ones: mark them.
  - Notifications: Cheers and Updates say On, the others have a switch. Party's "Ahead +2" is gone before it can be read. A half-typed weight goes to the lock screen as it is.
  - Bringing in an old log from another app. On an iPhone opened in plain Safari, a hint to add it to the home screen.
  - Text running under the clock on Now could fade out at the top. Does the coach's crossed-off note keep its typewriter look and plate colours, now that the notifications are plain?
- **Take the animation about the new points out again** (the owner, 2026-12-31: "have it play for the next few days for people opening the leaderboard for the first time since updating, then remove it, set a timer"). It stops by itself on 2027-01-08 (`NEW_TILL`), a message to the home chat comes that day, and `points.mjs shown` fails from then on. What goes with it is in the note over `NEW_TILL` in `app.html`; the mark `newPoints` in `docs/data.md`; the sentence in `DESIGN.md` stays. Small, page only: a `v1.31.x`, or along with whatever's next.
- **Decided for them in v1.31, theirs to change.** The running week moved over, not only the next one. Food and new bests went up with the workouts. A walk of a mile still counts as a workout of its own, but not on a day with lifts. All 15 for growth only from 3 lifts on. Runs and walks go against your usual, not the last one, so a short one before a long one brings nothing. Ticked by hand is 8.
- **The new points on real phones** (v1.31). Is as much as usual really about 12 for effort, by the watch and without one? Do the two halves feel right against each other, and is a fifth workout counting only for what it has more understood? Has somebody still not updated (the Leaderboard says who)?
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

`create_session` with `source_url` https://github.com/Xxytham/hundred-days-hard, `source_revision` and `outcome_branch` both `main`, no `environment_id` (it gets this one, with the server's key), and `effort` `xhigh` (the owner, 2026-12-28: v1.20 started in medium, "we can afford to use high or extra"); `get_session` shows whether it took. Title: `v1.34 ` and what it's about in one to three words ("v1.30 Rest timer"). Start every one from the same home chat: a chat started by a chat can only go 8 deep, and the home chat was 5th. Tell the owner its name, and archive nothing.

Fill in the prompt below. The owner's words go in whole and unedited. Nothing about their health data, their email or anyone's name.

```
You're making the next update of 100 Days Hard, v1.34.

WHAT THE OWNER WANTS (their words)
<everything they said about this update, word for word>

SETTLED SO FAR
<what was decided in the other chat, and why. Nothing yet? Take this part out.>

CONFIRM FIRST. Read up, then tell the owner in one short message what you're going to build, what you decided yourself, and anything that differs from what they said or saw, so they can catch it. Build nothing until they say go here.

Read CLAUDE.md first: how the owner works, and how an update ships. Then "Waiting" in NEXT.md (the rest of that file is for the chat that started you), and only the docs for what you're changing.

"Simple and direct" is about the words. The app itself should feel expensive and sophisticated, and do a lot.

It's finished when it's out, the owner knows what's new, and CLAUDE.md, DESIGN.md, docs/ and NEXT.md say what's true now, including anything the owner told you about how to work.
```
