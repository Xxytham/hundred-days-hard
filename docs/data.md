# Saving, backups and the data's shape

**Never lose anything.** Read this before touching what's stored.

### Saving and speed (v1.9-beta.6; the numbers and tools are in `ROUND2.md`)

- **Saving a tap costs a few KB, not all of history.** `hundred-days-hard.v1` holds the whole copy, as always, plus `rev`. `save(id)` puts the day, `settings` or `goals` on a list (`changed`), and right after the running code finishes `writeNew()` writes just those to `hundred-days-hard.v1.new`. `foldIn()` writes the whole copy and clears it: when the app is left or closed (`leaving()`), 3 s after an open that found newer pieces, or at once when over 30 days changed. Opening reads the whole copy, then `readNew()` lays the newer pieces over it (all of them when `rev` matches; otherwise only those with a later `updatedAt`, because an older version of the app wrote the whole copy meanwhile). **Anything that changes state has to call `save()`**, or it's only kept once the app is left.
- **`node bench/saved.mjs` after any change to saving.** It kills the app at bad moments, cuts writes short, fills the storage and mixes in an older version.
- **`node bench/same.mjs --base=<ref>` after any speed work**: two versions, the same taps, every screen, write and call to Android compared. `bench/bench.mjs` and `bench/flame.mjs` measure.
- **Kept instead of redone:** a saved workout's points (`sessionPts()`, dropped by `save(date)`; the day on screen is never kept), day sums (`dayNo()`, `addDays()`), what an exercise's name says (`nameFacts`: hold, body weight, assisted, standard). Never change the point objects `strengthData()` hands out.
- While a workout covers the screen, the page under it is redrawn 60 ms later (`renderUnder()`), so a tap shows first.
- **Backup:** APK writes `Download/100 Days Hard/100-days-hard-backup.json` once things settle (10 seconds without a change) or when you leave the app, since v1.9-beta.6 (skipped while the app has no data, so a fresh install can't overwrite a good backup). "Send a copy" opens the share sheet. Restore merges by `updatedAt` per document, newest wins. The web version saves to the account automatically and can save/restore the same file.
### Large text and small screens (v1.9-beta.8)

The small script under the markup measures how much bigger the phone makes text (`--tz`, 1 = normal; on an iPhone it first applies the system's own text size, which web apps don't follow by themselves) and sets `html.big` / `html.huge` when that's a lot for the width of the screen. The rules at the end of the styles hold back only the giant figures and one-line rows, so they stay on the screen; ordinary text grows as asked. Anything new and large needs `min(Npx, …vw / var(--tz))`. Check new screens at 130% on 412 px (the owner's phone) and 150% on 360 px, with `html{-webkit-text-size-adjust:150%!important}`.
### Data shape (localStorage key `hundred-days-hard.v1`, and one db doc per key)

```
settings: { startDate, totalDays, calorieGoal, calorieAim: "lose"|"build", proteinGoal, stepsTarget, sleepTarget, workoutsTarget, unit: "lb"|"kg",
            habits: [{id, name, addedOn?, removedOn?, off?: [[from, to]]}], targetLog?: [{ from, calorieGoal, calorieAim, proteinGoal, stepsTarget, sleepTarget, workoutsTarget }], coach?: "min"|"off", plans?: { push|pull|legs|core|upper|lower: [{ name, group }] }, setupDone, groupsSorted?, othersSorted?, watchOffer?, goalNotifs? (false = off), notifAsked?, autoOffered?, workoutOffered?, finishDismissed?, rounds?: [{startDate, totalDays, endDate?, goals?, split?}] (v1.4 adds endDate, the round's ladders as they stood, and "ppl"|"ryan"), code? (the name or code from setup or Settings; exactly "Ryans" switches on that split, v1.4), lastExport?, sex?: "m"|"f", birthYear?, food? (false = workouts only), seenRedesign? (the one-time what's new sheet was shown; unset = not yet, set at the end of setup), countdownOff? (true = the built-in countdown hidden, v1.1.3), healthSource? ("samsung" | "garmin", v1.5), rowing? (true = the Rowing tab on, false = turned off, unset = never chosen; v1.6), repTargets? ({ exKey: "8–10" }, rep targets from the plan screen, v1.5), theme? ("light" | "dark" | "onyx", unset = follows the phone, v1.9), duoName? (the name used for the head to head, v1.9), boardNo? (true = its invitation put away), evening? (false = no evening reminder, v1.11), weighUnit? (the unit of weigh-ins without their own, set at the first switch, v1.11), updatedAt }
goals:    { updatedAt, list: [{ id, name, focus, group?, steps: [{ id, text, done, doneDay }] }] }
days["YYYY-MM-DD"]: {
  kcal, protein, kcalSrc: null|"manual"|"health", weight, weightUnit? ("lb"|"kg", the unit it was made in, v1.11), habits: {habitId: bool},
  health: null | { steps, sleepMin, deepMin?, remMin?, lightMin?, sleepStart?, sleepEnd? (epoch ms, v1.1), bodyFat?, bmr?, restHr?, sleepHr?, hrv?, vo2?, spo2?, burned?, active?, nutr?: { fiber, sodium, vitC, … }, sessions?: [{ name, strength, start, min, sec?, kcal?, auto, walk?, miles?, steps?, row?, m?, water?, hr?, hrMax? }], meals?: [{ t, meal? (1–4), kcal?, protein?, name? }] (v1.1, today's and yesterday's food entries) },   (older days may also hold an unused waterL)
  pushups?: [{ id, n, at, auto? }],   push-up sets on the fly, outside a workout (v1.9; auto = counted by the app)
  rows?: [{ id, m, sec, water?, iv?, src?, c2?, ses? }],   rowing times typed in or imported from a Concept2 logbook (v1.6/1.7); synced rows are sessions with row, sec, m and water
  autoTicks?: { taskId: bool },   tasks the app ticked by itself
  workout: null | { type: "push"|"pull"|"legs"|"core"|"upper"|"lower"|"other", saved, savedAt,
                    exercises: [{ id, name, unit, group?, setList: [{ w, r, done?, rir? (0–4, 4 = 4+; v1.5), kind? ("warm" | "fail" | "part"; v1.5), auto? (= r when the app counted or timed it; v1.9) }], last?, bump?, weight, reps, sets }] },   weight/reps/sets = best set and count. Drafts only: last = last time's sets (hints), bump = an accepted 'Try heavier' {w or r, at}, done: false = the placeholder of an exercise not started yet
  updatedAt
}
```
Backup file: `{ app: "100-days-hard", format: 1, exportedAt, settings, goals, days }`.
