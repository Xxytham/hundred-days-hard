# The next update

v1.20 (code 135), Train together, is out. The next one is v1.21, code 136.

## Waiting

- **The owner is trying v1.20 for real** (2026-12-28: "I'll test it for real in the app"). What only real phones can show, so ask: two of them lifting at once (does the bar come within a minute, do the sets follow within seconds?), a set logged on the lock screen while the other trains, a cheer with the app closed (up to an hour), how the end feels in the hand.
- **The new points start by themselves on the Monday after both phones have v1.20.** Until then the Leaderboard says "Food counts from Monday", or "Food counts once … updates".
- **Decided for them in v1.20, theirs to change:** past the calorie range later in the day, food's 5 points are 2 again; two workouts in a day count as one for the points, the better one; cardio alone is 3; Train together is on for both until switched off.
- **Did v1.19 and v1.20 install themselves overnight, with a notification in the morning?** With Auto Blocker on, what does the app say, and which screen opens? (Neither could be tried on a real Samsung.)
- **The owner decides:** registering with Google before 2027, or Android will refuse updates from outside the stores. Free for up to 50 phones (`docs/updates.md`).
- **Words the new test found** (`bench/tests/words.json`), to shorten with the next change to those screens, then `UPDATE=1 node bench/tests/words.mjs`: "Open the switch" (what stops an update), "Middle of the range", "Lay the phone down", "Where does the phone go?", "Shows the time", "Scan to get the app", "Finish every task to cross a day off", and three long explanations behind a ? (energy, strength and rowing compared).

## Planned for after it: v1.21, The Forecast (its chat confirms first, and builds once the owner says go there and v1.20 is out)

The owner, 2026-12-28, to the suggestion of a forecast: "That sounds great, maybe a more concrete goals section with date goals and estimates living there can go with it?" Drawn: `design/mockups/forecast/screens.png` (the HTML beside it), also https://claude.ai/artifact/Rfi2UxjfsBVWMkum5HeMjj. Agreed 2026-12-28 ("That sounds good. Tell a builder chat to start working on that with confirmation first in extra mode"):

- **Goals become a number and a date.** A lift (weight × reps), body weight, reps or time. The day you want is circled in blue marker; the day you'll get there at your pace is worked out from what's logged, and nothing has to be ticked.
- **Goals page:** the next one to come true as a day sheet from the future, then a row per goal: estimate, days early or late, and a ruler from today to day 100 with both dates on it.
- **One goal:** the line so far, going on dotted to the goal with how sure it is as a fading wedge, your pace against the pace the date needs, and the steps on the way, each with its date.
- **After a set that brings a goal closer:** the days between are torn off, and the new date is on top. A big moment, only for a goal that moved by a day or more, once a workout.
- **Leaderboard:** one line, "Likely final score", where both scores are heading.
- **You see each other's goals** (the owner: "I think we should be able to see each other's goals, doing a head to head should mean most things like that are shared, for now no need to worry about toggling on and off"). Goals has You and the other's name on top; theirs can be read, not changed, and one they reached can be cheered. No switch for it. The one exception, agreed: a body weight goal shows a weight, and sharing weight already has its own switch in the head to head, so theirs only shows if they share weight.
- **Its words** (the owner: "Are you remembering the kind of copy we'd need here for it to make sense?"): "On pace for" = the day they'll get there, everywhere; "by Feb 6" and "Goal date" = the day they want; "7 days early", "9 days late" only next to both; "Log 2 more" instead of "No estimate yet".
- **Honest:** no estimate before 3 sessions over 2 weeks, none when it's going the other way, and never one further off than a year.
- **Goals people have now stay as they are** (steps ticked by hand), get a date if they want one, and turn into the new kind only when the owner of them says so. Old backups open.
- **With it:** new exercises start with three sets, chart labels grow with the text size, and Back from a workout's plan keeps the picks.

## Starting the chat for it

Only when the owner says they're ready, and says what they want. Until then this is a list. The home chat plans and starts chats; it builds nothing itself. It can plan the next update while one is being built, but that one's chat starts only once the one before it is out. A plan made there goes along under "Settled so far", but the new chat still says what it's going to do and waits for a go of its own (the owner: "have it confirm what its going to do, so I can catch anything"). Push `NEXT.md` first: the new chat starts from what's on `main`.

`create_session` with `source_url` https://github.com/Xxytham/hundred-days-hard, `source_revision` and `outcome_branch` both `main`, no `environment_id` (it gets this one, with the server's key), and `effort` `xhigh` (the owner, 2026-12-28: v1.20 started in medium, "we can afford to use high or extra"); `get_session` shows whether it took. Title: `v1.21 ` and what it's about in one to three words ("v1.21 Rest timer"). Start every one from the same home chat: a chat started by a chat can only go 8 deep, and the home chat was 5th. Tell the owner its name, and archive nothing.

Fill in the prompt below. The owner's words go in whole and unedited. Nothing about their health data, their email or anyone's name.

```
You're making the next update of 100 Days Hard, v1.21.

WHAT THE OWNER WANTS (their words)
<everything they said about this update, word for word>

SETTLED SO FAR
<what was decided in the other chat, and why. Nothing yet? Take this part out.>

CONFIRM FIRST. Read up, then tell the owner in one short message what you're going to build, what you decided yourself, and anything that differs from what they said or saw, so they can catch it. Build nothing until they say go here.

Read CLAUDE.md first: how the owner works, and how an update ships. Then "Waiting" in NEXT.md (the rest of that file is for the chat that started you), and only the docs for what you're changing.

"Simple and direct" is about the words. The app itself should feel expensive and sophisticated, and do a lot.

It's finished when it's out, the owner knows what's new, and CLAUDE.md, DESIGN.md, docs/ and NEXT.md say what's true now, including anything the owner told you about how to work.
```
