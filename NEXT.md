# The next update

v1.19 (code 134) is out. The next one is v1.20, code 135.

## Waiting

- **v1.20, Train together: go given 2026-12-28 ("Go ahead and start the building chat, everything here looks good to bring to life"). Its chat is building it; nobody else changes the app until it's out.** Drawn: `design/mockups/train-together/screens.png` (the 8 screens, on the real app in Onyx at 130%; the HTML beside it has the bar, the opened page and the end), also https://claude.ai/artifact/B8aDW8EZVcsmRHKQm8ZesU.
  - **The bar:** 68 px at the very top of every screen, the log and the search included, so the keyboard and the keys at the bottom never cover it. You left, them right: what each is doing (last set, or the rest), over one steel bar that gets a plate per finished set, gold for a new best. The page moves down for it. Left half = your workout, right half = both workouts side by side, with Cheer.
  - **No starting or inviting:** the two are paired already. When one starts, the other's phone shows it with "Train too"; when both train, it's on.
  - **Their new best** lights up in the bar, not full screen, so it never lands on top of a set being typed. The big moment is the end: what you lifted together, and each one's best set.
  - **Points: food goes on top, nothing else shrinks.** Tasks up to 10 a day (70), workouts 20 (up to 4 a week, each 3 for doing it and up to 2 for the share of its lifts that matched or beat last time, against your own numbers only), new bests 10 (2 at 5), and food up to 5 a day extra (2 for logging it, 3 more for the calorie range, or the minimum when building): 35 on top, so a week can reach 135. The owner: "logging food and hitting your daily target/minimum should reward a lot of points, just enough so missing a day will disadvantage you compared to an opponent who has been logging and reaching their target each day, but it shouldn't be the only thing that matters to win", then "Don't think there should be a penalty for not logging, it should just push us to log by meaning we can get more points by the end of the week". So never minus points, and nothing on screen about points lost. Starts on a Monday, on both phones at once; past weeks keep their scores (`LEADERBOARD.md`).
  - **With it:** a cheer as a notification, two workouts in one day.
- **Find out first: the update that didn't go in by itself.** `bench/phone/update.sh run` on v1.19 (2026-12-28): 24 of 27 fine, and the three that failed are one thing. After the job was refused twice (a workout, then a party's hold), the third `cmd jobscheduler run -f` started no install at all within a minute (no `PackageInstallerSession` in the log). An untouched job a little later did go in. Not known whether it's the app (`UpdateJob`, `Update.away()`, `free()`), Android's wait after a refusal, or the slow simulator.
- **Once v1.20 is out, ask the owner:** did it install itself overnight, with a notification in the morning? With Auto Blocker on, what does the app say, and which screen opens? (v1.19 brought both; neither could be tried on a real Samsung.)
- **The owner decides:** registering with Google before 2027, or Android will refuse updates from outside the stores. Free for up to 50 phones (`docs/updates.md`).
- **Words the new test found** (`bench/tests/words.json`), to shorten with the next change to those screens, then `UPDATE=1 node bench/tests/words.mjs`: "Open the switch" (what stops an update), "Middle of the range", "Lay the phone down", "Where does the phone go?", "Shows the time", "Scan to get the app", "Finish every task to cross a day off", and three long explanations behind a ? (energy, strength and rowing compared).

## Planned for after it: v1.21, The Forecast (being planned, no go)

The owner, 2026-12-28, to the suggestion of a forecast: "That sounds great, maybe a more concrete goals section with date goals and estimates living there can go with it?" Drawn: `design/mockups/forecast/screens.png` (the HTML beside it), also https://claude.ai/artifact/Rfi2UxjfsBVWMkum5HeMjj. Proposed, not agreed:

- **Goals become a number and a date.** A lift (weight × reps), body weight, reps or time. The day you want is circled in blue marker; the day you'll get there at your pace is worked out from what's logged, and nothing has to be ticked.
- **Goals page:** the next one to come true as a day sheet from the future, then a row per goal: estimate, days early or late, and a ruler from today to day 100 with both dates on it.
- **One goal:** the line so far, going on dotted to the goal with how sure it is as a fading wedge, your pace against the pace the date needs, and the steps on the way, each with its date.
- **After a set that brings a goal closer:** the days between are torn off, and the new date is on top. A big moment, only for a goal that moved by a day or more, once a workout.
- **Leaderboard:** one line, "Likely final score", where both scores are heading.
- **You see each other's goals** (the owner: "I think we should be able to see each other's goals, doing a head to head should mean most things like that are shared, for now no need to worry about toggling on and off"). Goals has You and the other's name on top; theirs can be read, not changed, and one they reached can be cheered. No switch for it. The one exception to look at: a body weight goal shows a weight, and sharing weight already has its own switch in the head to head, so theirs only shows if they share weight.
- **Its words** (the owner: "Are you remembering the kind of copy we'd need here for it to make sense?"): "On pace for" = the day they'll get there, everywhere; "by Feb 6" and "Goal date" = the day they want; "7 days early", "9 days late" only next to both; "Log 2 more" instead of "No estimate yet".
- **Honest:** no estimate before 3 sessions over 2 weeks, none when it's going the other way, and never one further off than a year.
- **Goals people have now stay as they are** (steps ticked by hand), get a date if they want one, and turn into the new kind only when the owner of them says so. Old backups open.
- **With it:** new exercises start with three sets, chart labels grow with the text size, and Back from a workout's plan keeps the picks.

## Starting the chat for it

Only when the owner says they're ready, and says what they want. Until then this is a list. The home chat plans and starts chats; it builds nothing itself. It can plan the next update while one is being built, but that one's chat starts only once the one before it is out. A plan made there goes along under "Settled so far", but the new chat still says what it's going to do and waits for a go of its own (the owner: "have it confirm what its going to do, so I can catch anything"). Push `NEXT.md` first: the new chat starts from what's on `main`.

`create_session` with `source_url` https://github.com/Xxytham/hundred-days-hard, `source_revision` and `outcome_branch` both `main`, no `environment_id` (it gets this one, with the server's key), and `effort` `xhigh` (the owner, 2026-12-28: v1.20 started in medium, "we can afford to use high or extra"); `get_session` shows whether it took. Title: `v1.20 ` and what it's about in one to three words ("v1.20 Rest timer"). Start every one from the same home chat: a chat started by a chat can only go 8 deep, and the home chat was 5th. Tell the owner its name, and archive nothing.

Fill in the prompt below. The owner's words go in whole and unedited. Nothing about their health data, their email or anyone's name.

```
You're making the next update of 100 Days Hard, v1.20.

WHAT THE OWNER WANTS (their words)
<everything they said about this update, word for word>

SETTLED SO FAR
<what was decided in the other chat, and why. Nothing yet? Take this part out.>

CONFIRM FIRST. Read up, then tell the owner in one short message what you're going to build, what you decided yourself, and anything that differs from what they said or saw, so they can catch it. Build nothing until they say go here.

Read CLAUDE.md first: how the owner works, and how an update ships. Then "Waiting" in NEXT.md (the rest of that file is for the chat that started you), and only the docs for what you're changing.

"Simple and direct" is about the words. The app itself should feel expensive and sophisticated, and do a lot.

It's finished when it's out, the owner knows what's new, and CLAUDE.md, DESIGN.md, docs/ and NEXT.md say what's true now, including anything the owner told you about how to work.
```
