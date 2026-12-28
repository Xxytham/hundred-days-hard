# The next update

v1.19 (code 134) is out. The next one is v1.20, code 135.

## Waiting

- **Once v1.20 is out, ask the owner:** did it install itself overnight, with a notification in the morning? With Auto Blocker on, what does the app say, and which screen opens? (v1.19 brought both; neither could be tried on a real Samsung.)
- **The owner decides:** registering with Google before 2027, or Android will refuse updates from outside the stores. Free for up to 50 phones (`docs/updates.md`).
- **Words the new test found** (`bench/tests/words.json`), to shorten with the next change to those screens, then `UPDATE=1 node bench/tests/words.mjs`: "Open the switch" (what stops an update), "Middle of the range", "Lay the phone down", "Where does the phone go?", "Shows the time", "Scan to get the app", "Finish every task to cross a day off", and three long explanations behind a ? (energy, strength and rowing compared).
- **The first Monday on the leaderboard was December 28:** ask how it went (`ROUND2.md`, part 1, step 3).

## Starting the chat for it

Only when the owner says they're ready, and says what they want. Until then this is a list. The home chat plans and starts chats; it builds nothing itself. A plan made there goes along under "Settled so far", and a go said there counts in the new chat. Push `NEXT.md` first: the new chat starts from what's on `main`.

`create_session` with `source_url` https://github.com/Xxytham/hundred-days-hard, `source_revision` and `outcome_branch` both `main`, no `environment_id` (it gets this one, with the server's key), and `effort` only if the owner named one. Title: `v1.20 ` and what it's about in one to three words ("v1.20 Rest timer"). Start every one from the same home chat: a chat started by a chat can only go 8 deep, and the home chat was 5th. Tell the owner its name, and archive nothing.

Fill in the prompt below. The owner's words go in whole and unedited; what you add goes under "Settled so far". Nothing about their health data, their email or anyone's name.

```
You're making the next update of 100 Days Hard, v1.20.

WHAT THE OWNER WANTS (their words)
<everything they said about this update, word for word>

SETTLED SO FAR
<what was decided in the other chat, and why. Or: nothing yet>

GO OR PLAN
<PLAN: write the plan, end with one question, and build nothing until the owner says go in this chat.>
<or GO: the owner has said go. Build it, test it and release it as one update.>

FIRST
1. Read CLAUDE.md. "How the owner works with you" and "Working without waste" come before everything else.
2. Read NEXT.md, then only the files in docs/ for what you're changing. Search app.html, don't read it whole.
3. Tell the owner in two lines at most what you understood and what happens now.

RULES THAT NEVER BEND
- Simple and direct, in your replies and in the app.
- No lost data, and old backups still restore. Never a new signing key: GitHub signs it, android/VERSION starts it.
- One version for everybody at once: everything in bench/tests passes first, at 412 px with 130% text in Onyx and at 360 px with 150%.
- No real names or personal data in the code. The repo is public.
- Two surprises are hidden in the app (EGGS.md). Never say where, or hint at them.
- Risky, or can't be undone: ask first.

WHEN IT'S OUT
One short message: what's new, what to try first, what you couldn't test on a real phone, what they have to decide. Then bring NEXT.md up to date.
```
