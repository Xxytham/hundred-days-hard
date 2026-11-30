# The redesign

The owner wants 100 Days Hard to stop looking like other gym apps and like generic AI-made design. Every feature stays. Only the look, the layout and the wording change. It reaches existing users as **one normal update** with no data loss.

All the work happens on the `redesign` branch. `main` keeps shipping the current app until the owner approves the new one in chat 4. Pushing to `redesign` never builds or publishes anything, because the release workflow only runs on `main`.

**Every chat on this branch, read first:** `CLAUDE.md` (how the app works), this file (the plan and where it's up to), `DESIGN.md` once it exists (the chosen direction). Load two skills before touching anything the owner sees:
- `ui-unslop` (`.claude/skills/ui-unslop/`): avoids template and AI-looking UI.
- `unslop` (`.claude/skills/unslop/`, a copy of the unslop plugin kept in the repo): avoids AI-sounding words. Use the plugin's `unslop:unslop` if it's enabled too; they are the same skill.

## The four chats

| Chat | What it does | Done when |
|---|---|---|
| 1. Direction | Studies the current app with screenshots and checks this feature list against `app.html`, adding anything missing. Makes 2–3 clearly different directions as mockup pages the owner can open on the phone (publish each as a private Artifact and give the links), each showing Today, the workout remote and one Stats section in light and dark. The owner picks one (or mixes). Writes `DESIGN.md`: the reference, typefaces, colour tokens and what each colour means, corners, grouping, marks, numbers, motion, words. | The owner has picked a direction and `DESIGN.md` is committed. |
| 2. Today and workouts | Restyles the screens used most: Today (date, backup dot, day counter, streak, coach, food, tasks, weight, workout card, the + menu, pull to refresh, the number pad), the workout sheet (log, remote, timer, reorder, add, rename, breakdown), toasts. | The owner has tried it as a test page on the phone and is happy. |
| 3. Everything else | Stats (all sections, Compare, TNT and its Easter egg, coach notes), Progress, Goals, Settings, first-time setup, finish card, update banner, share and backup screens. Optionally the Android widget and the launch screen. | Every box in the feature list is ticked. |
| 4. Test and ship | Full test pass (below), including the owner's real backup. Adds a one-time "what's new" screen. Merges into `main`, bumps `android/VERSION`, writes the changelog, pushes, checks the signed release, republishes the artifact. | The owner has the update on the phone. |

A chat can stop partway. Before it ends, it writes what it did and what's next in **Handoff notes** at the bottom of this file and pushes, so the next chat carries on without the owner explaining anything.

Show the owner work on the phone throughout: wrap the page with `tools/wrap_page.py` and publish it as a private Artifact test page, or send screenshots at 412×915 (the owner has a Samsung S25 Ultra).

## What must not change

These keep everyone's data and the update path safe. A redesign that breaks one of them can't ship.

- **The stored data.** `state` (`settings`, `goals`, `days`) and its shape as written in `CLAUDE.md`, the localStorage keys (`hundred-days-hard.v1`, `.coach`, `.coachIntro`, `.coachStats`, `.fuelView`, `.fullSync`, `.fullSync.stats`), the artifact database documents, and the backup file format (`{ app, format: 1, exportedAt, settings, goals, days }`). Old backups must still restore. A new setting is allowed only if it's optional, with a default and a migration in the loader.
- **The calculations.** Streaks, targets by date (`TG()`), auto-ticks, workout counting, est. 1RM and body weight scoring, holds, Compare percentiles, calories burned, the coach's facts. Restyle what's around them, not the maths.
- **The bridge to Android.** Every `AndroidBridge` method the page calls and every `window.__…` callback the Java side calls (`__aiChunk`, `__aiResult`, `__aiStatus`, `__appBack`, `__healthPermission`, `__healthResult`, `__notifyPermission`, `__onResume`, `__restoreText`, `__shortcut`, `__updateState`), and the widget snapshot from `pushWidget()`. Home-screen shortcuts (`hundreddayshard://log/<type>`) keep working.
- **Updates.** The update check, banner logic and install flow, the release workflow, `tools/wrap_page.py`, `web/build.sh`, `web/sw.js`'s caching. The signing key: never make a new one (see `CLAUDE.md`).
- **The owner's hard-won fixes.** Things that exist because something went wrong: the number pad (no phone keyboard for numbers), `renderSoon()` instead of redrawing on `change`, the `RISKY`/`sheetJump` guard after the keyboard closes, Undo on discards and removes, "Discard" only while nothing is logged, never removing an exercise from a plan by itself, a tap after a scroll being ignored on goal strips, toasts never blocking taps, no `<datalist>`. Keep the behaviour even when the look changes.
- **No personal data in code**, and the owner's health data never goes into the repo or a published page.

Markup, CSS, class names, layout, copy, icons and animations can all change. Keep `data-action` names where you can, because the click dispatcher, `TAP_BUZZ` and `RISKY` list them. If one is renamed, update every list that mentions it.

## Feature list

Tick each one when it's rebuilt in the new design and checked on a 412×915 screenshot. Chat 1 adds anything missing.

### Everywhere
- [ ] Tabs: Today, Stats, Progress, Goals, with the slide between them
- [ ] Day counter in the top corner (ring with the gear), opens Settings
- [ ] Backup dot (green, yellow or red) next to the date, opens Settings → Backup
- [ ] Update banner with the release's description and download progress
- [ ] Toasts (with Undo where there is one), placed so they never cover a button
- [ ] Haptics on the same actions as now
- [ ] Light and dark themes, reduced motion
- [ ] Back button closes the open thing first (pad, row, sheet, menu)

### First-time setup
- [ ] Welcome with an editable number of days, or restore a backup
- [ ] "Today is day n" with the last day's date
- [ ] Targets: Lose fat / Build muscle, Suggest for me (with what's missing), I know my numbers
- [ ] Daily tasks: presets plus custom
- [ ] Samsung Health step (APK only), done

### Today
- [ ] Date and moving between days
- [ ] Streak with the last 7 days
- [ ] Coach: first hello with I'm ready, the barbell loader with captions, words inking in, bold numbers, ⋯ menu (new note, minimize, turn off), minimized one-liner
- [ ] Line under the coach: calories and protein still to go
- [ ] Food: calories and protein bars that fill and count up, colour by status, tap to type with the pad, synced vs typed
- [ ] Daily tasks checklist, self-ticking tasks with the filling checkbox, "still need …" workout hint
- [ ] Body weight entry
- [ ] Workout card once a workout exists, Edit workout, Breakdown
- [ ] + button with the Push / Pull / Legs menu and when each was last done
- [ ] One-time cards: add auto tasks, workouts a day, watch stats
- [ ] Finish card at the end of the challenge, Start another round
- [ ] Pull to refresh (APK with Samsung Health)
- [ ] Today's number pad (Calories → Protein → OK, ▾ to put away)

### Workout sheet
- [ ] Group headings per day type, Other at the bottom, empty ones hidden
- [ ] Collapsed exercise rows: not started vs started, "usually …" / "3 sets · best …"
- [ ] Open exercise: last time, sets done, current set, Remove
- [ ] The remote: set name, weight and reps (hold − / + to repeat), always-open pad, + Set N, Done
- [ ] Live check line against last time (▲ ▼ =, "In the green", "N reps to match")
- [ ] Nothing open: Start …, Up next · …, Finish workout
- [ ] Try heavier
- [ ] Holds: seconds, Time it with count-in, the clock and buzzes
- [ ] Cable lb/kg toggle, assisted and bodyweight wording
- [ ] + Add exercise, auto-sorting into groups with the toast, coach sorting with Undo
- [ ] Reorder or remove: drag between groups, rename (Save button), remove with Undo
- [ ] "Not push day? Discard" while nothing is logged
- [ ] Breakdown after Finish: one sentence, the strip of marks, exercises / sets / weight moved, each exercise's best set against last time, New best tags
- [ ] Reopening a saved workout shows the rest of the plan as not-started rows

### Stats
- [ ] Connect card for watch stats, Not now
- [ ] Section tiles with icon and headline: Strength, Body, Heart, Sleep, Energy, Food
- [ ] Line stats (weight, body fat, BMR, resting HR, HRV, VO2 max, blood oxygen) with change since day 1, coloured by trend
- [ ] Bar stats (sleep and stages, calories eaten, protein, burned, eaten − burned, steps, workout minutes) with the 7-day average and goal line
- [ ] One tile open per section, its chart under it
- [ ] Strength trend chart; Compare: ask age and sex, overall percentile and level, Push/Pull/Legs/Core balance, Your lifts with the level ladder
- [ ] Food: one tile per nutrient against its amount or limit, where the calories came from
- [ ] Energy: calories burned with its footnote when worked out
- [ ] All that fuel: TNT mountain or water, the toggle, count-up, and the Easter egg when the mountain is tapped (keep it hidden)
- [ ] Coach note under each section, with its menu

### Progress
- [ ] Strength tickers: Push / Pull / Legs toggle, grouped by muscle with each group's change, each exercise's chart (green and red stretches), upbeat line, "also on …", body weight note
- [ ] The N grid with perfect days, streak and average kcal

### Goals
- [ ] Overall bar, goals grouped into Strength / Cardio / Body
- [ ] Collapsed row with the strip of three and tap to tick, sliding along, Undo
- [ ] Open ladder hardest at the top, add and edit goals and steps

### Settings
- [ ] Groups and rows with value, switch or chevron, one row open at a time
- [ ] Goals: Track food, calorie goal and aim, protein, steps, sleep, workouts a day, weight unit
- [ ] Daily tasks: add, remove, rename
- [ ] Notifications and widget (APK)
- [ ] Coach: on / minimized / off, set up (download)
- [ ] Challenge: length, today is day, new round
- [ ] About you: age and sex
- [ ] Samsung Health (APK)
- [ ] App: update, share with friends (link, QR, share, copy), backup (send a copy, restore, when last sent)

### Outside the page (optional, chat 3)
- [ ] Android widget (`res/layout/widget.xml`, `Widget.java`), only the views widgets allow
- [ ] Launch screen and app icon (`tools/make_icon.py`), if the direction calls for it
- [ ] iPhone icons in `web/icons/`, and the friends' page `web/get/index.html`

## Test pass before shipping (chat 4)

1. Restore the owner's real backup (they send it in the chat; keep it in the session scratchpad, never commit it) into the new page and check every screen against the same data in the current app: same streak, same totals, same charts, same percentiles, same plan order.
2. Restore an old backup shape (pre-v0.20 drafts, pre-v0.4 settings) and a fresh install.
3. Fake `window.AndroidBridge` (see `CLAUDE.md`) for Health Connect results, coach streaming, updates, shortcuts, backups, Back.
4. A full workout: start from + and from a shortcut, log sets with the pad, a hold with Time it, add, rename, reorder, remove with Undo, finish, breakdown, reopen.
5. 412×915 screenshots of every screen in light and dark, plus reduced motion. Run the `ui-unslop` review pass and the `unslop` pass on all text.
6. No page errors in the console. `TEST=1 android/build.sh` compiles if native files changed.
7. Before shipping, ask the owner to send themselves a backup.

## Shipping it (chat 4)

- Merge `redesign` into `main` (fast-forward or a merge commit; don't rewrite `main`'s history).
- Add a one-time "what's new" screen on first open after the update. Store that it was seen as an optional setting (e.g. `settings.seenRedesign`), defaulting to unseen for existing users and seen for fresh installs (they never saw the old look).
- Bump `android/VERSION` (`code` +1; a new `name`, probably `1.0`) and add the `## v<name> · Short description` changelog section. Push `main`. Then follow "Shipping a change" in `CLAUDE.md`: check the signed release, republish the artifact.
- Update `CLAUDE.md` so it describes the new design (and the Design section points to `DESIGN.md`), and delete this file or mark it done.

## Handoff notes

Newest at the top. Each chat adds: date, what it did, what's next, anything the owner said that matters.

- **2026-11-30, setup.** Made this branch, this plan and feature list, the `ui-unslop` skill and a repo copy of `unslop`. Nothing in the app has changed yet. Next: chat 1 (direction). The owner's words: "make it anew, with similar features… so it no longer resembles AI clichés", and it should steer away from cliché UI elements, not only cliché text. The owner likes the current look, so a direction that keeps the bumper-plate colours (with their meaning) is fine to offer, as long as it doesn't look like the usual kit.
