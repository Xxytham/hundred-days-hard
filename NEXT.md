# The next update

v1.21 (code 136), The Forecast, is out. The next one is v1.22, code 137.

## Waiting

- **v1.22, a leaderboard for more than two (being planned, no go).** The owner, 2026-12-29: "Start tests to check if three person weekly challenge works well, and whether you can add people to your week and their points carry over", then "it should look different, not just a squished in third bar. Create some art boards, plan animations and how it'll make sense and all", then, while a heavier idea was being drawn (a steel table that tips): "Maybe a little simpler, more points focused instead of a design that limits us? Let's start with a simple leaderboard, like from any health tracking app with leaderboards, like strata, and make it just make sense. After a bit we'll improve the design, make it look nice for the moment."
  - **For two or three, no more** (the owner, to the first drawing: "Yep, for now it's fine", and "I also think that for now it should be specialized for 2 or 3 people so it looks more intentional"). The belt going for now is fine with them too.
  - **Dialed, not loud** (the owner, to big blocks with thick red, green and white bars: "Very christmassy so far, and basic with big bold text, maybe we make it more dialed?"). So almost no colour, moderate type and exact numbers. Never the points split in red and green. **Red is you, always** (the owner: "could you make the bar that is me always a different color and a brighter red with hdr based on how much I'm winning?"): deep red when you're behind, the app's red around level, bright with a glow and a white-hot core from about 15 ahead. Everybody else is a grey, on everyone's own phone. Today is marked in ink.
  - **Drawn:** `design/mockups/leaderboard/screens.png` (7 screens, the HTML beside it), also https://claude.ai/artifact/7iLd8GC4FZNZR9TqMBkFmp. The scores side by side with today's points under them, the leader first and in ink. One chart of the week: a line each, going on dotted to the likely final score, with the name and that number at its end. Under it a table of where the points come from, the highest in each row in ink. Then How points work, and Add person while there are two. Tap a score: that person's page, every point by day and kind, and what they did this week with Cheer. It replaces the two pads, the big bar and the belt.
  - **The day sheet's binding** has all three with their scores, the leader first (the widget the same). **The bar of Train together** has a third each: name, what they're doing, their sets as plates.
  - **Adding someone:** any day, everyone together on the same Wi-Fi, the same number on every phone, everyone says yes. Same promise step as pairing now, never another way in. Their points since Monday count at once, so they can win that week; nobody's past weeks change. A phone that's left over while two pair is told so.
  - **Leaving is only for the one who leaves** (proposed): the others go on, and everyone keeps their past weeks. Today it ends for both and clears them.
  - **Level scores:** both in ink, and both win the week (proposed).
  - **Everyone needs v1.22 before a third can join** (proposed): the app says whose phone has to update.
  - **Moves** (the owner: "Add some animations and movement in the leaderboard section"), all of it working in `design/mockups/leaderboard/motion.html`, also https://claude.ai/artifact/FVy2UgU1dkBUUxLvjd8fmM: on opening, each line draws on from where you last saw it, yours last, its number counting up with it, then a light runs along yours; passing someone, the scores trade places and your line flares; someone new has their line drawn from Monday; a finger on the chart rolls the scores and the table back to that day; at the end the week is drawn from Monday to Sunday and your line burns if you won.
  - **HDR:** brighter than white on a screen that can (an S25 Ultra can). Not tried yet whether Android's WebView lets a page do it (the window's HDR colour mode, and an HDR picture or canvas for the line); the glow is what everyone else gets. Has to be tried on the owner's own phone before saying it works.
  - **Tested on v1.21** with three pretend phones and the real server code: `duo` holds one other person and the server two boxes for each pair. Three pairing at once: two find each other, the third waits at "Now tap Pair on the other phone" and is never told why. Once paired there's no way to add anyone; leaving ends it for both and clears the past weeks and the belt. Pairing on a Wednesday already counts Monday and Tuesday, the same on both phones. Party with three passes its checks (`party.mjs three`), so a room of more than two has a pattern.
  - **Goals** gets the third name beside You and the other one (not drawn, it's one more word on the rule).
- **The Forecast on real phones** (what only they can show, so ask): do the dates look right for what they've really logged; does "days sooner" come too often or never; how do both moments feel in the hand; do the two of them see each other's goals once both have v1.21? A backup from the phone would let a chat check the dates against real training (offered 2026-12-28, not sent yet).
- **Updates by themselves:** v1.21 came in the old way, so **v1.22 is the first to go in about a minute after the phone is locked**. Did it, and did the notification say so? With Auto Blocker on, what does the app say, and which screen opens? (Neither could be tried on a real Samsung.)
- **v1.20 for real** (2026-12-28: "I'll test it for real in the app"): two of them lifting at once (does the bar come within a minute, do the sets follow within seconds?), a set logged on the lock screen while the other trains, a cheer with the app closed (up to an hour), how the end feels in the hand.
- **The new points start by themselves on the Monday after both phones have v1.20.** Until then the Leaderboard says "Food counts from Monday", or "Food counts once … updates".
- **Decided for them, theirs to change.** v1.20: past the calorie range later in the day, food's 5 points are 2 again; two workouts in a day count as one for the points, the better one; cardio alone is 3; Train together is on for both until switched off. v1.21: a body weight goal shows the other one only what's left to go; goals from before v1.21 stay private until they're changed; "days sooner" only when a date is the earliest it has ever been.
- **The owner decides:** registering with Google before 2027, or Android will refuse updates from outside the stores. Free for up to 50 phones (`docs/updates.md`).
- **Words the new test found** (`bench/tests/words.json`), to shorten with the next change to those screens, then `UPDATE=1 node bench/tests/words.mjs`: "Open the switch" (what stops an update), "Middle of the range", "Lay the phone down", "Where does the phone go?", "Shows the time", "Scan to get the app", "Finish every task to cross a day off", and three long explanations behind a ? (energy, strength and rowing compared).

## Starting the chat for the next one

Only when the owner says they're ready, and says what they want. Until then this is a list. The home chat plans and starts chats; it builds nothing itself. It can plan the next update while one is being built, but that one's chat starts only once the one before it is out. A plan made there goes along under "Settled so far", but the new chat still says what it's going to do and waits for a go of its own (the owner: "have it confirm what its going to do, so I can catch anything"). Push `NEXT.md` first: the new chat starts from what's on `main`.

`create_session` with `source_url` https://github.com/Xxytham/hundred-days-hard, `source_revision` and `outcome_branch` both `main`, no `environment_id` (it gets this one, with the server's key), and `effort` `xhigh` (the owner, 2026-12-28: v1.20 started in medium, "we can afford to use high or extra"); `get_session` shows whether it took. Title: `v1.22 ` and what it's about in one to three words ("v1.22 Rest timer"). Start every one from the same home chat: a chat started by a chat can only go 8 deep, and the home chat was 5th. Tell the owner its name, and archive nothing.

Fill in the prompt below. The owner's words go in whole and unedited. Nothing about their health data, their email or anyone's name.

```
You're making the next update of 100 Days Hard, v1.22.

WHAT THE OWNER WANTS (their words)
<everything they said about this update, word for word>

SETTLED SO FAR
<what was decided in the other chat, and why. Nothing yet? Take this part out.>

CONFIRM FIRST. Read up, then tell the owner in one short message what you're going to build, what you decided yourself, and anything that differs from what they said or saw, so they can catch it. Build nothing until they say go here.

Read CLAUDE.md first: how the owner works, and how an update ships. Then "Waiting" in NEXT.md (the rest of that file is for the chat that started you), and only the docs for what you're changing.

"Simple and direct" is about the words. The app itself should feel expensive and sophisticated, and do a lot.

It's finished when it's out, the owner knows what's new, and CLAUDE.md, DESIGN.md, docs/ and NEXT.md say what's true now, including anything the owner told you about how to work.
```
