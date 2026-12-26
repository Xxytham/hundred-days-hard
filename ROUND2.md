# v2.0, "Round 2": the plan

One big update. The working name is "Round 2"; the owner may rename it. The point: **people shouldn't lose motivation and quit without meaning to.** Read this before working on v2.0, and tick things off here.

**The owner's one rule**, for replies and for every word in the app: keep it simple and, more importantly, direct. Don't explain what can already be seen.

The plan is a starting point. Challenge anything you'd do better.

## The night of 2026-12-26 (the owner's words, in this order)

(Betas ended with v1.9: every release is for everyone.) Push each app change as its own tested beta, so a problem in one never holds up the rest. If something could lose data or can't be undone, leave it for the owner. If stuck, note it and move on.

- [x] **1. Finish the optimizations and push them.**
- [x] **2. Make the leaderboard private, just the owner and their dad.** Turn off the public board; head to head is the only leaderboard. Pair in person: both phones on the same Wi-Fi, both tap Pair, check that the same number shows on both, no other way to join. It lasts until one of them leaves; scores start over every Monday. Encrypt what's shared, so only the two phones can read it, not even the server. When someone from the public board updates, remove their entry from it. Keep what works for two (the race, cheers, wins, the side contest, the Monday replay), remove the rest. Obvious to someone who has never seen it.
- [x] **3. Hunt for problems.** Fresh agents use the whole app as a first-time user, a daily user mid-workout, and the owner's dad with large text. Every screen in every theme. Fix the bugs, list what's a matter of taste.
- [x] **4. Draw the redesign, don't build it into the app.** Three completely different directions, at least one in real 3D. Each shows Today, logging a set, the head to head and crossing off a day, to tap through on a phone. Keep the features people recognize; the calendar look, fonts and layout can all change. The most used things within thumb reach, fewer buttons. Judge them hard, redo the weak ones, say which one to pick.
- [x] **5. Surprise the owner.** Five features they haven't thought of that would keep people coming back, and a working demo of the best one, separate from the app, easy to open.

How it went: v1.9-beta.6 (faster), beta.7 (the private head to head), beta.8 (over 50 fixes) and beta.9 (Android: size and battery). The betas didn't touch the iPhone app or the web version.

The branch `backup/night` holds the drawings' and the flipbook's source (`night-drafts/designs/`) and the bug hunters' notes. It never goes into `main`. Keep it until a direction is picked and its source is somewhere else.

In the morning, one short message: what got faster with real numbers, what's new, the links to tap through, what couldn't be tested, what the owner needs to decide, and a short text to send their dad to get set up.

## Part 1: fast, ultra-ergonomic, full of features (first)

- [x] **1. Optimize**, with the look unchanged. Method and numbers below.
- [ ] **2. Rethink the main screens**: everything easy to reach and quick to do, fewer buttons, more features. Drawings before anything is built.
- [ ] **3. Fix what feels off after the first Monday on the leaderboard** (December 28, 2026). Ask the owner how it went.

## Part 2: a fresh design (after part 1 works well)

The owner, 2026-12-26: a **fresh design, not a polish of the current one**. The calendar look, the fonts and the layout can all change.

- [x] **Show a few really different directions as drawings first.** Nothing gets built before the owner picks. Part 1's step 2 and this can share the same drawings.
  1. **Monument** (real 3D, https://claude.ai/artifact/8hNP8MiAX1bx3r7LopAS5u): your days are a stone tower that widens with every day in a row and narrows where you missed one. Tasks are stones you slide home. **The one to pick, if it runs smoothly on the owner's phone.** Not tried on a real phone yet.
  2. **The Hand** (https://claude.ai/artifact/HYVx7rqhoCPGc4Q2eZNrGs): each task is a printed card in your hand. Flick it up when it's done; the played cards turn over into the day. The runner-up, and the safer one: light, and it already has cards for people's own tasks.
  3. **Flip** (https://claude.ai/artifact/HxGMXedmVK7mFiUwAU8Xk5): a flip-dot departure board that clatters over.
- [ ] **The owner picks one.** 2026-12-26: impressed by The Hand's animations; wants the best of all the drawings in one even better design. Likes what's physical, features that are specific, and the head to head with one person you know, near you. Asked how The Hand would cover everything the calendar does. Nothing gets built yet.
- [x] ~~Everything is a card~~ (dropped by the owner the same day: "cards aren't where I want to go with the app").
- [ ] **What the owner wants instead:** the clean feel, a more ergonomic UI, then awesome animations like the ones in The Hand. Keep what's happening now apart from data and history. Anything that organizes it and does more with less, while the user still feels sophisticated.
- [x] ~~One square~~ (https://claude.ai/artifact/Sdn2EyvaDXSEuU3Xc9GT2e): not picked. "A little basic and fancy websitey", not the expensive feel. Big flat colour and huge type read as a website.
- [ ] **The app as it is now, cleaned out and split into Now and History** (the owner's idea, 2026-12-26). Plan approved the same day, with the week in place of the hundred on Now ("I think we're really getting somewhere here"). **The demo: https://claude.ai/artifact/HzCo92a4Am6vHRTFJTX3NG** (source on `backup/night`, `night-drafts/designs/clean/`), the owner likes the organization and finds the look worse than the app's own: "let's start by updating the current with the new concept of organization, but not the design quite yet. Apply it to the real app now." **In the real app since v1.9-beta.10, the look unchanged.** Next: Settings as a short list that opens, and the rarely used parts of the workout log behind one button. Then the design. As planned:
- [x] **The leaderboard first** (2026-12-26, v1.9-beta.11): the owner wants the app focused on the competition for now, the score back on top, a History that doesn't scroll forever, and nothing on the board that looks primitive. What and why: `LEADERBOARD.md`. Next: Settings and the workout log's rarely used parts.
- [x] **One version at a time** (2026-12-26, v1.9): no more betas; every release goes to everyone. The counter fills to your best and turns gold past it, and push-ups can be logged any time without a workout.
  - Keeps the paper day sheet, the red stroke, the hundred, the coach, the tasks and the workout log.
  - **Now** (was Today): one screen, no scrolling. The day sheet, the coach in two lines, one list of what's left with everything said once, the workout button across the bottom. Done things move onto the sheet.
  - **History** (was Stats, Progress, Goals and Rowing): opens on the hundred, then one line per subject. Strength is there once, not twice.
  - The bottom bar: Now, History and the score, in place of five tabs and the strip on top.
  - The workout log keeps its table and pad; what's rarely used is put away. Settings becomes a short list that opens.
  - Expensive: the sheet is the one real object, with light and depth, and everything around it is quiet. Four text sizes. Red is done; no blue or green bars. Motion with weight, from The Hand.
  - In the demo: the week is seven small copies of the day sheet, and today's place is empty because it's the big one. Tap a day and the two trade places. The line under a row is its progress. A finished task flies to its square on the sheet, which swings. Crossing off: the sheet comes forward, a real marker with bristles, then the page goes to its square on the wall chart in History. The light on the wall and the paper follows the time of day.
  - The saved data doesn't change.
- [ ] **Keep the features people recognize**: crossing off a day, the hundred, the streak, tasks that tick themselves, the workout log, the coach, the weekly board. How they look and where they sit can change.
- [ ] **Clear out what's left of the original design underneath**, including the old colour names and panel layouts in `app.html`.
- [ ] **A smooth move**: nobody opens the update and feels lost, and no saved data is lost. Old data and old backups must open in it.
- [ ] Rewrite `DESIGN.md` for the picked direction, and the Design part of `CLAUDE.md`. "Cross it off" stops being the rule once a new direction is picked.

## Five features nobody asked for (2026-12-26)

1. **The flipbook.** Every day crossed off adds one page to a hundred-page flipbook. Flick it with your thumb and a small hand-drawn film plays, up to today, and stops. The ending only exists once you've drawn it. A missed day is a missing page, and the film jumps there. The weights in it are yours. (The demo: https://claude.ai/artifact/DNTDkHpXxGfbUSuMHSi7Va)
2. **Sealed letters.** You and your head-to-head partner each write the other a note that opens only on the day they cross off day 50, or day 100. Locked the same way as the head to head.
3. **A small day.** When a day is about to be lost, one tap swaps it for a ten-minute version. It counts, mended in gold, and the run goes on. For the days people quit on.
4. **The forecast.** The days ahead show what's coming at your pace: "185 bench, day 71". Every good set pulls the date closer while you watch.
5. **Stickers.** A cheap NFC sticker on your water bottle and one on your gym bag. Touch your phone to it: the water ticks, or the workout starts. Nothing to open. (Android.)

## Left for the owner to decide (from the bug hunt, 2026-12-26)

- **lb/kg:** switching the unit relabels past weigh-ins without converting them (180 lb becomes 180 kg). Fixing it rewrites saved numbers, so it waits for a yes.
- A new exercise starts with one set. Three would save taps.
- Ticking a goal's step could tick the easier ones below it.
- "Reps left", "W F P" and "+ Target" in the workout are never explained.
- "Your name, or a code" in setup confuses people who have no code.
- Back on the first page of a workout's plan throws the picks away without asking.
- Next and Start sit in the same place in the plan, so quick taps can start the workout early.
- Two workout types on one day aren't possible.
- The head to head has no notifications and isn't on the widget. A cheer or a win could be one.
- Chart labels are small (10 to 11 px) and don't grow with large text.

## Not tried on a real phone yet (2026-12-26)

- Pairing two phones on one Wi-Fi. A VPN, iCloud Private Relay or mobile data can keep them from finding each other.
- beta.9 on Android: the coach writing, a Samsung Health sync, the widget, Send a copy, an update from inside the app. The smaller build was checked in an Android 15 emulator, but its browser part doesn't run there.
- beta.10: how Now and History feel under a thumb (rows leaving the list, swiping the week, opening a line), and Now at the owner's text size, where the first morning list still scrolls.
- beta.11: the score counting up on top, the plates and the pads on a real screen, and the coach talking about the race.
- iPhone: the new way the app opens, and text that follows the phone's size (out since v1.9; the jump from v1.8.4 was tested in a desktop browser, with 60 days of data).
- v1.9: the gold moment while doing push-ups (can the light sensor be fooled by the brighter screen?), its rumble, the bright light on pick-up, and the Push-ups shortcut.
- v1.9.1: the update notification on a real phone. It first shows for the update after this one.
- The drawings and the flipbook: how smooth they are, and the buzzes.
- Known, not fixed: if Android ends the page's process to free memory, the whole app closes with it (`onRenderProcessGone`).

## Then

- [ ] **Measure the speed again** against `bench/results/after-step-1.json` and fix anything that got slower. **Do this before the release, every time.**
- [ ] **Release v2.0 to everyone**, iPhone included (web app, `/get/` and the artifact too), with everything from the 1.9 betas.

## How to optimize

1. Profile first: flame graphs of opening, tabs, ticking a task, logging a set, scrolling, a long history, Health Connect syncs, the background job, battery, app size, the build and the tests.
2. Rank the worst bottlenecks. That's the to-do list.
3. Hand items to subagents in parallel, as many as actually help, without letting them overwrite each other in `app.html`.
4. Mindset: "My really good engineer friend looked at this and said there's a 10x improvement in here. I just can't find it. Can you help?"
5. Benchmark every change before and after. Keep what's measurably faster, drop the rest, and report the real numbers.

## The tools (`bench/`)

| Command | What it does |
|---|---|
| `node bench/bench.mjs --base=<git ref>` | The app now against an older version, on made-up data (100 and 400 days). `--only=`, `--days=` run a part, `--save=` keeps the numbers. |
| `node bench/flame.mjs --out=<folder>` | Flame graphs (SVG) and the slowest functions. |
| `node bench/saved.mjs` | Tries to lose data: kills the app at bad moments, cuts writes short, fills the storage, mixes in an older version. Run it after any change to saving. |
| `node bench/pair.mjs` | Two phones and the real server code: pairing, a week, cheers, Monday, leaving, a dishonest server. Run it after any change to the head to head. |
| `node bench/same.mjs --base=<git ref>` | Walks both versions through every screen and fails on any difference in what's drawn, saved or sent to Android. Run it after any speed change. |

## What step 1 brought (v1.9-beta.5 → beta.9)

Milliseconds until the screen is ready, with 100 and 400 days of history. All of it is in `bench/results/after-step-1.json`.

| | 100 days | 400 days |
|---|---|---|
| Log a set | 35 → 12 | 54 → 15 |
| Plan a workout | 95 → 24 | 285 → 30 |
| Start the workout | 101 → 50 | 241 → 64 |
| Tick a task | 26 → 23 | 44 → 28 |
| Open Stats | 58 → 29 | 114 → 44 |
| Open Progress | 98 → 46 | 123 → 50 |
| Open the app | 356 → 278 | 423 → 332 |
| Samsung Health, everything new | 425 → 49 | 6,625 → 303 |

- Written for one tap: 425 KB → 4 KB (100 days), 1,689 KB → 1.4 KB (400 days).
- iPhone, opening again without a connection: never → 0.3 s. On slow 3G: 7.2 → 0.3 s.
- Android download: 10.8 → 3.0 MB. The widget's waking alarms: 48 a day → 0. App starts in the background: about 72 → 25 a day.
- Scrolling, Goals, Settings and turning a day didn't change.

The numbers come from a computer slowed down 4 times, not from a phone. Compare them with each other only.
