# The next update

v1.19 (code 134) is out. The next one is v1.20, code 135.

## Waiting

- **Planning v1.20 (started 2026-12-28, nothing picked, no go).** The owner: "Lets start planning the next update. Take a very quick look, let me know what you think you'd like to work on, and plan how we organize builder and tester and planner chats". Suggested: Train together (a workout with your head-to-head partner, live on both phones), with a small fix list.
- **Find out first: the update that didn't go in by itself.** `bench/phone/update.sh run` on v1.19 (2026-12-28): 24 of 27 fine, and the three that failed are one thing. After the job was refused twice (a workout, then a party's hold), the third `cmd jobscheduler run -f` started no install at all within a minute (no `PackageInstallerSession` in the log). An untouched job a little later did go in. Not known whether it's the app (`UpdateJob`, `Update.away()`, `free()`), Android's wait after a refusal, or the slow simulator.
- **Once v1.20 is out, ask the owner:** did it install itself overnight, with a notification in the morning? With Auto Blocker on, what does the app say, and which screen opens? (v1.19 brought both; neither could be tried on a real Samsung.)
- **The owner decides:** registering with Google before 2027, or Android will refuse updates from outside the stores. Free for up to 50 phones (`docs/updates.md`).
- **Words the new test found** (`bench/tests/words.json`), to shorten with the next change to those screens, then `UPDATE=1 node bench/tests/words.mjs`: "Open the switch" (what stops an update), "Middle of the range", "Lay the phone down", "Where does the phone go?", "Shows the time", "Scan to get the app", "Finish every task to cross a day off", and three long explanations behind a ? (energy, strength and rowing compared).
- **The first Monday on the leaderboard was December 28:** ask how it went (`ROUND2.md`, part 1, step 3).

## Starting the chat for it

Only when the owner says they're ready, and says what they want. Until then this is a list. The home chat plans and starts chats; it builds nothing itself. It can plan the next update while one is being built, but that one's chat starts only once the one before it is out. A plan made there goes along under "Settled so far", and a go said there counts in the new chat. Push `NEXT.md` first: the new chat starts from what's on `main`.

`create_session` with `source_url` https://github.com/Xxytham/hundred-days-hard, `source_revision` and `outcome_branch` both `main`, no `environment_id` (it gets this one, with the server's key), and `effort` only if the owner named one. Title: `v1.20 ` and what it's about in one to three words ("v1.20 Rest timer"). Start every one from the same home chat: a chat started by a chat can only go 8 deep, and the home chat was 5th. Tell the owner its name, and archive nothing.

Fill in the prompt below. The owner's words go in whole and unedited. Nothing about their health data, their email or anyone's name.

```
You're making the next update of 100 Days Hard, v1.20.

WHAT THE OWNER WANTS (their words)
<everything they said about this update, word for word>

SETTLED SO FAR
<what was decided in the other chat, and why. Nothing yet? Take this part out.>

<One of these two:>
PLAN FIRST. Show the owner the plan, with anything you need to know, and build nothing until they say go here.
GO. Build it, test it and release it.

Read CLAUDE.md first: how the owner works, and how an update ships. Then "Waiting" in NEXT.md (the rest of that file is for the chat that started you), and only the docs for what you're changing.

"Simple and direct" is about the words. The app itself should feel expensive and sophisticated, and do a lot.

It's finished when it's out, the owner knows what's new, and CLAUDE.md, DESIGN.md, docs/ and NEXT.md say what's true now, including anything the owner told you about how to work.
```
