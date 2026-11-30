# The redesign

The owner wants 100 Days Hard to stop looking like other gym apps and like generic AI-made design. Every feature stays. Only the look, the layout and the wording change. It reaches existing users as **one normal update** with no data loss.

All the work happens on the `redesign` branch. `main` keeps shipping the current app until the owner approves the new one in chat 4. Pushing to `redesign` never builds or publishes anything, because the release workflow only runs on `main`.

**Every chat on this branch, read first:** `CLAUDE.md` (how the app works), this file (the plan and where it's up to), `DESIGN.md` (the chosen direction, "Red-letter days"). Load two skills before touching anything the owner sees:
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
- [ ] Update banner's other states: "Opening the installer…", "Tap Update on Android's prompt", allow installs then Try again, "Couldn't download it" / "Update cancelled" with Try again, and the "You already have the newest version" and "Updated" toasts
- [ ] Restoring a backup merges, newest copy of each day wins; toasts "Restored N items", "Everything in that backup is already here", "That file isn't a 100 Days Hard backup"
- [ ] Goal-met toast while the app is open (protein, calories, steps, sleep), once per goal per day, held back while a bar or box is still filling
- [ ] A new day at midnight saves yesterday's unfinished workout (toast), drops an empty one, and closes a sheet left open
- [ ] Web version offline: changes kept in the browser and synced later (backup dot goes red)
- [ ] Sheets lock the page behind them; tapping the backdrop closes them
- [ ] Home-screen shortcuts (Push / Pull / Legs) start that workout, or open today's
- [ ] Text selection, long-press menus and pinch-zoom off outside text boxes

### First-time setup
- [ ] Welcome with an editable number of days, or restore a backup
- [ ] "Today is day n" with the last day's date
- [ ] Targets: Lose fat / Build muscle, Suggest for me (with what's missing), I know my numbers
- [ ] Daily tasks: presets plus custom
- [ ] Samsung Health step (APK only), done
- [ ] Progress dots across the steps and a Back button on each
- [ ] Units (lb/ft or kg/cm) on the targets step; Suggest for me asks sex, age, weight, height, body fat range and activity, then shows a suggestion with "change it after two weeks"
- [ ] Tasks step marks self-ticking tasks as auto and has an "Add your own task" box
- [ ] "You're set." summary with the plate, the targets and the number of tasks; a weight entered in setup becomes today's weigh-in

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
- [ ] Day bar outside the challenge: "Before the challenge" / "After the challenge"; viewing and editing a past day (prev/next, or from The N grid)
- [ ] Food source line: from Samsung Health with when it was checked, waiting for Samsung Health, "Typed in by you" with Use Samsung Health numbers, the web's "Copy the day's totals" hint
- [ ] Line under the coach when nothing is eaten yet, and "No calories were entered" on a past day
- [ ] "Let Samsung Health tick steps, sleep and workouts" link when permission is missing
- [ ] Restore card ("New here, or on a new phone?") while there's no data; "No daily tasks yet"
- [ ] Body weight hint (+/− since day N, or the last weigh-in as a placeholder)
- [ ] Workout card states: In progress with Continue workout vs Saved; each exercise with its sets, or "Bodyweight"
- [ ] Coach states: Set up coach (download), getting ready, "Getting your latest numbers…", "Yesterday's note" / "An earlier note" (faded), "Couldn't write a note just now"
- [ ] Workouts-a-day card picks 1 / 2 / 3; the auto-tasks card names what it adds
- [ ] Finish card facts (perfect days, best streak, workouts, weight change, biggest gain) and Not now; Start another round sheet (30 / 75 / 100 or any number, Start day 1)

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
- [ ] Renaming an exercise used elsewhere asks Everywhere / Just this workout / Cancel; taking a known name joins its history (toast)
- [ ] Discard needs a second tap ("Tap again to discard"), then Undo
- [ ] Sheet head: day type and "Today" or "Day N" when logging a past day; the hint line at the top changes with progress
- [ ] Group headings show "N of M" done
- [ ] Bottom button states: "Tap an exercise to start" (disabled), "Save changes" on a saved workout
- [ ] A first-ever day type opens the add box by itself; a new exercise starts at 0 × 10
- [ ] Cable exercises show the weight in the other unit too ("≈ 45 lb")
- [ ] For 450 ms after the keyboard closes, taps on Finish, Discard, × and Remove are ignored; the + and the sticky bottom hide while typing a name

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
- [ ] A section appears only once it has data; Food tiles and food stats in Energy hide when Track food is off
- [ ] Heart notes that Samsung Health doesn't share HRV or stress
- [ ] Strength empty state; Compare's empty states (needs a weigh-in, no exercise has a standard yet) and its "Change age or sex" link
- [ ] Food line on top: calories from protein, carbs and fat over the last 7 days

### Progress
- [ ] Strength tickers: Push / Pull / Legs toggle, grouped by muscle with each group's change, each exercise's chart (green and red stretches), upbeat line, "also on …", body weight note
- [ ] The N grid with perfect days, streak and average kcal
- [ ] Tap a day in The N grid to open it on Today; legend (all tasks / some / nothing); "N days to go" or "Finished"
- [ ] Tapping the selected Push / Pull / Legs again folds the list; a type's empty state; the summary line ("Push strength is up 3.2% …")

### Goals
- [ ] Overall bar, goals grouped into Strength / Cardio / Body
- [ ] Collapsed row with the strip of three and tap to tick, sliding along, Undo
- [ ] Open ladder hardest at the top, add and edit goals and steps
- [ ] Empty state explaining ladders, with goal ideas to add in one tap and an "add your own" box
- [ ] Edit mode: add a harder step, remove steps, focus note, group override, "Tap again to delete" then a "Goal deleted" toast
- [ ] Done steps show "Day N"; finished goals sort to the bottom of their group; each group heading has its own count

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
- [ ] "Changes count from today on" for targets; "Today is day" shows the dates of day 1 and the last day
- [ ] Goal notifications "On, but Android hasn't allowed them yet" with Allow notifications; widget "Allow background updates"
- [ ] Samsung Health row: connected / partly shared (Allow the rest) / not connected, plus Check now, Health Connect settings and the how-to steps
- [ ] Updates row: up to date with when it was checked, "Couldn't check", Reinstall the latest version, iPhone "Updates itself"
- [ ] Backup row differs by platform: APK file in Download, Claude account sync, iPhone Save to Files, browser only
- [ ] Share: QR hidden if it can't load; "Link copied" / "Link selected" fallback; the Android and iPhone install steps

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

- **2026-11-30, chat 1 (done).** The owner picked round two of the Calendar direction ("I like everything for now") and asked for a coach with more character: "not a drill sergeant, but an eloquent advisor". Wrote `DESIGN.md` (idea, surfaces, colour tokens and meanings, type, grid, marks, charts, motion, words, coach voice, and a table of how each current piece translates). Gave the coach its character in `app.html`: `COACH_VOICE`, shared by the Today note, the Stats notes and the first hello, new `VIBES` and `INTRO_FALLBACK`. Tested that the prompts build with a fake bridge and no page errors; the real wording from Gemini Nano can only be checked on the owner's phone. Next: chat 2 (Today and workouts) restyles in this design, starting with the fonts (bundle Bodoni Moda and Schibsted Grotesk), the colour tokens, the day sheet and the hundred, then the workout sheet and remote. Still open for chat 2: whether going to the previous day animates as a page turned back, and how "over the range" reads now that red means done (DESIGN.md says ink).
- **2026-11-30, chat 1 (in progress).** Took 412×915 screenshots of the current app with made-up sample data, and added the missing features to the list above (update banner states, restore toasts, coach states, rename/discard details, empty states, Settings row states and more). Made three directions as mockups, each with Today, the workout remote and Stats → Sleep in light and dark; sources in `design/mockups/`, published as private Artifacts: A Logbook (ruled ledger paper, ink, tally marks, highlighter for bests) https://claude.ai/artifact/PoSzRrHH7mwPsUYTjmn5ex, B Plate rack (stamped steel, stencil numbers, food loaded as discs on a sleeve, bolts for the streak) https://claude.ai/artifact/7EtjjqPjArGG2djFNCASdo, C Wall calendar (100 squares crossed off in red, strict print grid, huge day number) https://claude.ai/artifact/L5BPkCDPqrAw4s2h92n7Nc. The owner liked C (Calendar) best but found it not special enough, with the dark mode too plain, and asked to learn from the best progress trackers and premium apps. Round two, `design/mockups/mock-calendar2.html`, https://claude.ai/artifact/2Y6JXmYUiEKQzVcac1fWgd, "Red-letter days": a tear-off day calendar sheet with a huge Bodoni Moda day number, a block that thins as days pass, the number inking red when every task is done (red-letter day), red squares in the hundred; dark mode keeps the paper sheet light in a dark room. Borrowed: one hero per screen (Oura), a reward for a whole day (Streaks' gold days), a real-world convention done properly (Flighty's airport boards). Next: the owner's verdict on round two, then `DESIGN.md`.
- **2026-11-30, setup.** Made this branch, this plan and feature list, the `ui-unslop` skill and a repo copy of `unslop`. Nothing in the app has changed yet. Next: chat 1 (direction). The owner's words: "make it anew, with similar features… so it no longer resembles AI clichés", and it should steer away from cliché UI elements, not only cliché text. The owner likes the current look, so a direction that keeps the bumper-plate colours (with their meaning) is fine to offer, as long as it doesn't look like the usual kit.
