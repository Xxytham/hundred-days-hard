# v2.0, "Round 2": the plan

One big update. The working name is "Round 2"; the owner may rename it. The point: **people shouldn't lose motivation and quit without meaning to.** Read this before working on v2.0, and tick things off here.

**The owner's one rule**, for replies and for every word in the app: keep it simple and, more importantly, direct. Don't explain what can already be seen.

The plan is a starting point. Challenge anything you'd do better.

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
| `node bench/same.mjs --base=<git ref>` | Walks both versions through every screen and fails on any difference in what's drawn, saved or sent to Android. Run it after any speed change. |

The numbers come from a computer slowed down 4 times, not from a phone. Compare them with each other only.
