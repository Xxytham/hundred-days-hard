# v2.0, "Round 2": the plan

One big update. The working name is "Round 2"; the owner may rename it. The point: **people shouldn't lose motivation and quit without meaning to.** Read this before working on v2.0, and tick things off here.

**The owner's one rule**, for replies and for every word in the app: keep it simple and, more importantly, direct. Don't explain what can already be seen.

The plan is a starting point. Challenge anything you'd do better.

## The night of 2026-12-26 (the owner's words, in this order)

Push each app change as its own tested beta, so a problem in one never holds up the rest. If something could lose data or can't be undone, leave it for the owner. If stuck, note it and move on.

- [ ] **1. Finish the optimizations and push them.**
- [ ] **2. Make the leaderboard private, just the owner and their dad.** Turn off the public board; head to head is the only leaderboard. Pair in person: both phones on the same Wi-Fi, both tap Pair, check that the same number shows on both, no other way to join. It lasts until one of them leaves; scores start over every Monday. Encrypt what's shared, so only the two phones can read it, not even the server. When someone from the public board updates, remove their entry from it. Keep what works for two (the race, cheers, wins, the side contest, the Monday replay), remove the rest. Obvious to someone who has never seen it.
- [ ] **3. Hunt for problems.** Fresh agents use the whole app as a first-time user, a daily user mid-workout, and the owner's dad with large text. Every screen in every theme. Fix the bugs, list what's a matter of taste.
- [ ] **4. Draw the redesign, don't build it into the app.** Three completely different directions, at least one in real 3D. Each shows Today, logging a set, the head to head and crossing off a day, to tap through on a phone. Keep the features people recognize; the calendar look, fonts and layout can all change. The most used things within thumb reach, fewer buttons. Judge them hard, redo the weak ones, say which one to pick.
- [ ] **5. Surprise the owner.** Five features they haven't thought of that would keep people coming back, and a working demo of the best one, separate from the app, easy to open.

Unfinished work is on the branch `backup/night`: its parents are `main`, the head to head and each helper's work, and its files hold `night-drafts/` (designs, the flipbook, the bug hunters' notes, and `backup.sh`, which updates it). It never goes into `main`; delete it once everything has shipped.

In the morning, one short message: what got faster with real numbers, what's new, the links to tap through, what couldn't be tested, what the owner needs to decide, and a short text to send their dad to get set up.

## Part 1: fast, ultra-ergonomic, full of features (first)

- [ ] **1. Optimize**, with the look unchanged. Method and numbers below.
- [ ] **2. Rethink the main screens**: everything easy to reach and quick to do, fewer buttons, more features. Drawings before anything is built.
- [ ] **3. Fix what feels off after the first Monday on the leaderboard** (December 28, 2026). Ask the owner how it went.

## Part 2: a fresh design (after part 1 works well)

The owner, 2026-12-26: a **fresh design, not a polish of the current one**. The calendar look, the fonts and the layout can all change.

- [ ] **Show a few really different directions as drawings first.** Nothing gets built before the owner picks. Part 1's step 2 and this can share the same drawings.
- [ ] **Keep the features people recognize**: crossing off a day, the hundred, the streak, tasks that tick themselves, the workout log, the coach, the weekly board. How they look and where they sit can change.
- [ ] **Clear out what's left of the original design underneath**, including the old colour names and panel layouts in `app.html`.
- [ ] **A smooth move**: nobody opens the update and feels lost, and no saved data is lost. Old data and old backups must open in it.
- [ ] Rewrite `DESIGN.md` for the picked direction, and the Design part of `CLAUDE.md`. "Cross it off" stops being the rule once a new direction is picked.

## Five features nobody asked for (2026-12-26)

1. **The flipbook.** Every day crossed off adds one page to a hundred-page flipbook. Flick it with your thumb and a small hand-drawn film plays, up to today, and stops. The ending only exists once you've drawn it. A missed day is a missing page, and the film jumps there. The weights in it are yours. (The demo.)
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
- Chart labels are small (10 to 11 px) and don't grow with large text.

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
| `node bench/same.mjs --base=<git ref>` | Walks both versions through every screen and fails on any difference in what's drawn, saved or sent to Android. Run it after any speed change. |

The numbers come from a computer slowed down 4 times, not from a phone. Compare them with each other only.
