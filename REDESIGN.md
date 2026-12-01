# The redesign

The owner wants 100 Days Hard to stop looking like other gym apps and like generic AI-made design. Every feature stays. Only the look, the layout and the wording change. It reaches existing users as **one normal update** with no data loss.

All the work happens on the `redesign` branch. `main` keeps shipping the current app until the owner approves the new one in chat 4. Pushing to `redesign` never builds or publishes anything, because the release workflow only runs on `main`.

**Every chat on this branch, read first:** `CLAUDE.md` (how the app works), this file (the plan and where it's up to), `DESIGN.md` (the chosen direction, "Cross it off", first called "Red-letter days"). Load two skills before touching anything the owner sees:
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
- [x] Tabs: Today, Stats, Progress, Goals, with the slide between them
- [x] Day counter in the top corner (ring with the gear), opens Settings
- [x] Backup dot (green, yellow or red) next to the date, opens Settings → Backup
- [ ] Update banner with the release's description and download progress
- [x] Toasts (with Undo where there is one), placed so they never cover a button
- [ ] Haptics on the same actions as now
- [x] Light and dark themes, reduced motion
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
- [x] Date and moving between days
- [x] Streak with the last 7 days
- [x] Coach: first hello with I'm ready, the barbell loader with captions, words inking in, bold numbers, ⋯ menu (new note, minimize, turn off), minimized one-liner
- [x] Line under the coach: calories and protein still to go
- [x] Food: calories and protein bars that fill and count up, colour by status, tap to type with the pad, synced vs typed
- [x] Daily tasks checklist, self-ticking tasks with the filling checkbox, "still need …" workout hint
- [x] Body weight entry
- [x] Workout card once a workout exists, Edit workout, Breakdown
- [x] + button with the Push / Pull / Legs menu and when each was last done
- [x] One-time cards: add auto tasks, workouts a day, watch stats
- [x] Finish card at the end of the challenge, Start another round
- [x] Pull to refresh (APK with Samsung Health)
- [x] Today's number pad (Calories → Protein → OK, ▾ to put away)
- [x] Day bar outside the challenge: "Before the challenge" / "After the challenge"; viewing and editing a past day (prev/next, or from The N grid)
- [x] Food source line: from Samsung Health with when it was checked, waiting for Samsung Health, "Typed in by you" with Use Samsung Health numbers, the web's "Copy the day's totals" hint
- [x] Line under the coach when nothing is eaten yet, and "No calories were entered" on a past day
- [ ] "Let Samsung Health tick steps, sleep and workouts" link when permission is missing
- [ ] Restore card ("New here, or on a new phone?") while there's no data; "No daily tasks yet"
- [x] Body weight hint (+/− since day N, or the last weigh-in as a placeholder)
- [x] Workout card states: In progress with Continue workout vs Saved; each exercise with its sets, or "Bodyweight"
- [ ] Coach states: Set up coach (download), getting ready, "Getting your latest numbers…", "Yesterday's note" / "An earlier note" (faded), "Couldn't write a note just now"
- [ ] Workouts-a-day card picks 1 / 2 / 3; the auto-tasks card names what it adds
- [ ] Finish card facts (perfect days, best streak, workouts, weight change, biggest gain) and Not now; Start another round sheet (30 / 75 / 100 or any number, Start day 1)

### Workout sheet
- [x] Group headings per day type, Other at the bottom, empty ones hidden
- [x] Collapsed exercise rows: not started vs started, "usually …" / "3 sets · best …"
- [x] Open exercise: last time, sets done, current set, Remove
- [x] The remote: set name, weight and reps (hold − / + to repeat), always-open pad, + Set N, Done
- [x] Live check line against last time (▲ ▼ =, "In the green", "N reps to match")
- [x] Nothing open: Start …, Up next · …, Finish workout
- [ ] Try heavier
- [x] Holds: seconds, Time it with count-in, the clock and buzzes
- [ ] Cable lb/kg toggle, assisted and bodyweight wording
- [x] + Add exercise, auto-sorting into groups with the toast, coach sorting with Undo
- [x] Reorder or remove: drag between groups, rename (Save button), remove with Undo
- [x] "Not push day? Discard" while nothing is logged
- [x] Breakdown after Finish: one sentence, the strip of marks, exercises / sets / weight moved, each exercise's best set against last time, New best tags
- [x] Reopening a saved workout shows the rest of the plan as not-started rows
- [ ] Renaming an exercise used elsewhere asks Everywhere / Just this workout / Cancel; taking a known name joins its history (toast)
- [x] Discard needs a second tap ("Tap again to discard"), then Undo
- [x] Sheet head: day type and "Today" or "Day N" when logging a past day; the hint line at the top changes with progress
- [x] Group headings show "N of M" done
- [x] Bottom button states: "Tap an exercise to start" (disabled), "Save changes" on a saved workout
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

- **2026-12-01, chat 3: the smashed screen, shorter.** The owner: replace the broken-TV effect with a single green line off to the side, and keep the crack only briefly; as you look at it, it falls apart. `screenBreak()` now: the hole, shards and fractures (drawn once to an offscreen canvas) flicker in and hold for 1.3 s, then break into 28 wedges (between the fracture spokes, inner and outer) that drop off the screen one by one, clipped from the drawing, each with its own fling, spin and gravity; the rim glints fade as it goes. All that stays is one 2 px green line (`.scr-green`) about a third of the screen away from the blast, until the tap that mends it. The colour stripes, stuck pixels and ink bleed are gone.
- **2026-12-01, chat 3: the live heap.** The owner's challenge: after the first blast the sticks come back as physics objects that respond to the phone's tilt and shakes, still looking like a pile; the next blast brings the still heap back. Each blast now toggles `physOn` (new localStorage key `hundred-days-hard.tntPhys`, per phone). Live mode (`physPour()`, `physStart()`, `physStep()`, `heap.mode = "phys"`): every stick is a rigid rod of three circles; a spatial grid finds touching circles; sequential impulses with a little bounce and high friction (0.75), 4 passes a step, two steps on a slow frame; walls at the card's sides and a nearly flat floor; gravity from `devicemotion` (accelerationIncludingGravity, screen x right and y down, plus a small downward bias) with shakes from `acceleration`; a gentle pull to the middle so it stays a mound (a real tilt beats it). Sticks pour in one by one from the top. It sleeps after about 45 still frames and wakes on a tilt or shake (`imu.rest`). iPhone's motion permission is asked on the tap that lights the fuse. Ran at the display's full rate in the headless test with about 77 sticks; not tried on a real phone, so tilt direction and feel need the owner's check. Add `hundred-days-hard.tntPhys` to the list of keys when this ships.
- **2026-12-01, chat 3: HDR, a smashed screen and a real explosion.** The owner: instead of cracks, a hole blown in the screen with a smashed-TV effect at max brightness (HDR), which the TNT covers up; and a higher-fidelity explosion, not a "PowerPoint circle gradient". **Explosion** (`blastParticles()`, `fxStep()`, `fxDraw()` on the blast layer): about 90 fire puffs that cool white → yellow → orange → red as they grow (lumpy puff sprites from `puff()`, added with "lighter"), 130 sparks drawn as streaks along their speed, embers and dark chips falling with gravity, 46 smoke puffs rolling out and rising behind the sticks, the shockwave as a thin hot edge with haze; the old CSS flash and smoke circles are gone. **HDR**: `HDR_GLARE` is an 857-byte AVIF in PQ (BT.2020), a tiny core at about 1,600 nits inside a soft halo below SDR white (so it's a soft glow, not a disc, on non-HDR screens), added with `mix-blend-mode: plus-lighter` and `dynamic-range-limit: no-limit`; used for the full-screen flash and the glare at the blast (`hdrFlash()`), two stripes and three glints on the hole's rim. New bridge method `AndroidBridge.hdr(on)` (MainActivity: `getWindow().setColorMode(COLOR_MODE_HDR / DEFAULT)`, API 26+) turns the window's HDR mode on for the effect and off after; the page calls it only if it exists (`hdrOn()`), so the current APK just ignores it. **First blast** (`screenBreak()`, replaces `cracksAt()`): a black hole with a bright ragged rim where the heap was, glass shards and a spiderweb of fractures, dead ink bleeding out over 2 s with rainbow edges, stripes of pure colour down the screen, a few across, a band of stuck pixels, a flicker as it breaks. **Mending**: the fresh heap pours in on top (`.tnt-cv.over`, above the damage) and the damage fades out under it. Not tested: real HDR (headless Chromium draws it as SDR), the native `hdr()` (needs an APK build), and how Samsung's WebView composites HDR with plus-lighter. The pre-rendered PNG/AVIF sources are in the session scratchpad only; the data URI is the source of truth.
- **2026-12-01, chat 3: a faster blast that leaves the screen.** The owner: fly faster (most phones show it at 90–120 Hz), and every stick should end well off the screen instead of some sliding to the card's edge and slowing. For the blast the sticks move to a fixed full-screen canvas (`.tnt-ov`, `heapExplode()` converts them to screen coordinates; `heapOverlayOff()` removes it when all are gone, on a new pour, or at the wreck). Speeds 1,300–2,800 px/s, little drag, never below 900 px/s even after a knock, and a stick is dropped once it's past an edge; the screen is clear in about half a second. `heapDraw()` now draws the card (scorch, the heap at home) and the blast layer; `heapSticks()` draws the sticks on either.
- **2026-12-01, chat 3: the Easter egg, more dramatic.** The owner: on first use people should think they broke the app; after the tap they should doubt whether it will explode; the blast should catch them off guard; a longer fuse. Now (`tntBoom()`, `FUSE_MS = 2050`): every fuse lights and burns back toward its stick for 1.3 s (fuses are drawn per frame now, not in the sprite), ticks speeding up and the heap shivering; then the sparks sputter, shrink and some go out, the shiver and ticks stop; at 2.05 s it goes off. **The first time on a phone** (new localStorage key `hundred-days-hard.boomed`, per phone, not in backups; nothing in `state` changes): cracks spread across the screen from the blast (`cracksAt()`, a fixed overlay under toasts), every section, the title, the day sheet and the tab bar fall crooked and stay, a scorch mark stays where the heap was, and no heap comes back. The next tap anywhere is swallowed and mends it (`mendTap()`/`mend()`: the cracks fade, pieces click back one by one with ticks, a fresh heap pours in), or it mends itself after 25 s. Later taps: the long fuse and the blast, then the page eases back as before. Add `hundred-days-hard.boomed` to the "What must not change" list of keys when this ships.
- **2026-12-01, chat 3: the TNT heap on a canvas.** The owner wanted the sticks to pour in from the top, fuses unlit until tapped, and no spinning in the blast ("straight lines, with slight bounces, like they hit another piece, or another piece's shockwave pushed it"), and asked whether there's a better way to draw it. Moved the heap from SVG (one element and one Web Animation per stick, repainting the whole drawing each frame) to one `<canvas class="tnt-cv">`: the stick is drawn once into a sprite (`stickSprite()`, same look as `#sym-stick`), stamped per stick each frame (`heapDraw()`), with the motion worked out per frame (`heapFrame()`). State lives in `heap` and survives a Stats redraw (`heapAttach()` picks up on the new canvas; leaving Stats mid-pour settles it). `pileLayout()` keeps the old heap shape; the canvas spans the card with 90 px of headroom. **Pour** (`heapPour()`): bottom layer first, each stick falls from above, turns into place and bounces once. **Tap** (`tntBoom()`, still `data-action="tnt-boom"`): 0.5 s of lit, flickering fuses and the shiver, then `heapExplode()`: every stick flies straight out from the heap's foot, slowing; a big shockwave ring and three small ones (where sticks "go off") push whatever their front passes, and some sticks get one knock from a neighbour, each a kink with a little tumble, never a spin; they fade by about 1.4 s; the flash, smoke, card jolt and the page knocked askew are as before; a fresh heap pours in at 1.7 s. Reduced motion: no pour, no blast, haptics only. Water still uses `mountain()`.
- **2026-12-01, chat 3: All that fuel, as a heap.** The owner asked for "more fun and less scientific accuracy, more of a pile than a pyramid, prettier sticks". `pile(n, action)` replaces `mountain()` for TNT: sticks lie every which way in a rounded mound (layers from the bottom as `.m-row`, so they still rise in; seeded random, so it looks the same each time; each `<use>` sits in a rotated `<g>`, and `tntBoom()` still flings every `<use>`, checked). The stick (`#sym-stick`, now lying down) has a cream label, two bands, shading, an end cap and a lit fuse; the key icon uses it too. Past about 240 kg each stick stands for more (the key says "4 kg"); the crates are gone. `mountain()` is still used by the water view. The big figure's caption now says what it is: "average calories eaten a day", "average sleep a night", or "… this week" for totals.
- **2026-12-01, chat 3: Stats, round two (owner approved the list of fixes).** On every section but Strength the big figure is now the open stat (`statHero()`), its chart right under it (`.s-detail`), and the cells below are the section's other stats (tap one to make it the big one; same `statSel`/`stat-sel`). No more "7-day average" on each cell (the big figure says "a day this week"). Section words scroll sideways if they don't fit. Signs in big numbers use the text face (`signSoft()`, Bodoni's are hairlines). Bar charts: "day 1" and "day N" at the ends, one caption ("Goal met on 22 of 34 days."), the calorie range as two thin rules instead of a green band, goals as solid thin rules, bars without a goal in grey (`.b`), under a goal blue (`.b.under`). Compare: the level as a coloured word (no pill), no second percentile, no "strongest first", "You 13 reps, average 12 reps". Age − / + are square outlines (`.sbtn`). The Stats coach's "Writing…" is grey.
- **2026-11-30, chat 3: the workout room.** The owner wanted the workout "its own world while you're in it". The workout sheet and its breakdown now take the whole screen and are always dark (`.sheet.world`, added in `openWorkout()`/`showBreakdown()`, removed in `closeSheet()`; other sheets stay paper). Sticky head with the title and a × (`WS_X`, `close-sheet`, now in `RISKY` too); the bottom buttons sit at the screen's bottom. Nothing about logging changed.
- **2026-11-30, chat 3: coach "One line" and no arrows (owner feedback).** "One line" (`settings.coach = "min"`, unchanged in the data) now means the coach *writes* one sentence (under 22 words) and that's the whole note, on Today and under Stats sections, instead of cutting a long note to one line. Notes carry `one: true/false` (localStorage only); a note of the other length is rewritten, and switching length in the ⋯ menu ("Write one line" / "Write in full") or Settings writes a fresh one. Tapping a note no longer switches the mode. Settings rows have no arrows any more (they suggested going to another screen); a row that opens and has a switch shows a thin line before the switch, like Samsung's own settings. CLAUDE.md still describes the old minimize behaviour; update it in chat 4.
- **2026-11-30, chat 3: Settings, round two (owner feedback).** The owner: stop over-describing ("Calories and protein" under Track food, "Off, just workouts"), the targets say the obvious ("8,000 a day", "7 h a night") and sit among switches, the weight-unit text made no sense, "Goal notifications" is ambiguous, too many groups of one, and the App section's wording, instructions and green dots are legacy. Done in `renderSettings()`: rows show the value on the right with a small unit (`stRow()` rewritten; no subtitle, no dots, a chevron only when the row opens something, `opt.ctl` for a control on the row, `opt.warn` underlines a value that needs you in yellow). Groups: **Targets** (Calories, Protein, Steps, Sleep, Workouts, with one footnote "A change counts from today…"; open rows hold only their controls, Workouts explains the rule only at 2+), **Daily tasks** (the list itself, "ticks itself" on auto tasks, add box), **Tracking** (Track food switch, "Weight in" lb/kg on the row, Coach switch with In full / One line / Off, "Tell me when I hit a goal" switch with "Blocked by Android", widget, Samsung Health), **You and the challenge** (Age and sex, length, today is day with day 1 and the last day, new round), **App** (Updates, Share, Backup with "Sent 2 days ago"; text cut to one line each). Removed on purpose: the share page's install steps (the friends' page has them), the backup how-to list and the dot legend, the Health Connect how-to except when not connected. Toast "Food tracking on/off". Feature-list items about these rows need re-checking against this.
- **2026-11-30, chat 2 done; chat 3 started in the same session.** The owner: "It's good, let's move on and I'll fix it as we go." So chat 2 is accepted as is (the unticked Today/workout items above still want a look on screen). Chat 3, first pass (CSS mostly, nothing about the data or maths): `.panel` everywhere is a zone (2 px ink rule, name in Bodoni, no card); **Stats** has the sections as words on a rule (`.secs`, still `data-action="stat-tab"`, replacing the tile grid; the feature-list item "Section tiles with icon and headline" now means words plus the open section's headline as the big figure, `.s-hero`, units small via `unitSmall()`), tiles are printed cells two across, no shading under lines, falling lines and "over" bars in ink, the Stats coach like Today's (no avatar or gradient), the food split as a sentence; on Strength the hero replaces the panel's own big number when Compare isn't set up. **The header on other tabs** has a small tear-off sheet with the day instead of the ring (`#plate`; `gaugeSVG()` is still used by setup). **Progress**: group names in sentence case, the focus outline is a 3 px ink rule, The 100 has square cells, partly done days faded red (not blue). **Goals**: square marks, reached steps red, the next step outlined in ink, red bars. **Settings**: rows on the wall, group names in Bodoni over a 2 px rule, values in `--dim`, a square switch (ink when on). Not done yet: setup screens, Compare's ladder and bars, TNT and the Easter egg, the update banner, share and backup screens, Progress charts' details, the Push/Pull/Legs switch (still a square segmented control; DESIGN says words on a rule). Nothing in chat 3's feature list is ticked yet.
- **2026-11-30, chat 2 (owner feedback, round 4).** The owner: "structure it a bit better, so everything isn't just line, topic, line… no way to feel like you have entered a different space", a light/dark switch for the test only, a less basic top without "Every task done" / "Crossed off" (the mark says it), a line instead of the X, and no green dot by the date. Done: Today is now zones (see DESIGN.md, "Today in zones"; `zhead()` in `renderToday()`, `.z-*` CSS); the top has the weekday in bold, task squares beside the number (`.tk`), no footer; one strike line (`XMARK` is now one path); the backup dot only appears, as words, when a copy is due (`.bk-due`; the old header's `#bk-dot` hides when it's fine). This changes the feature-list item "Backup dot (green, yellow or red)" on purpose. The theme switch lives only in the test page's preamble (scratchpad), not in `app.html`. Next: the owner's verdict.
- **2026-11-30, chat 2 (owner feedback, round 3).** The celebration still didn't show for the owner, and they said "let's switch away from red letter day". Asked: keep the calendar look, change only the name and the reward. Found one likely reason it never showed (with reduced motion on, the code skipped it entirely; Samsung's "Remove animations" turns that on). Now a finished day is **crossed off**: two red marker strokes over the day number (`XMARK`, `.xmark`), a buzz per stroke, then the jolt and paper scraps from before (`celebrate()`; the stamp is gone), and the cross stays all day. The number stays ink. Words: "4 tasks to go", "Crossed off", "8 days crossed off in a row", "Finish every task to cross a day off". DESIGN.md is renamed "Cross it off". Internals still use `sheetRed`/`redRun`/`runRed()` (they track whether the day just got done). Not seen on the owner's phone yet. Next: the owner's verdict.
- **2026-11-30, chat 2 (owner feedback, round 2).** The owner couldn't see the celebration (their test data already had the day finished, so nothing new happened; the test page's sample data now resets once), saw a black sliver above the red number (the red layer's clip stopped at the glyph box, which is shorter than the figure because of the 0.78 line height; it now reaches past it), and took the thin gear for a sun (now a cog with square teeth, in ink). Next: the owner's verdict.
- **2026-11-30, chat 2 (owner feedback, round 1).** The owner tried the test page: some numerals lost strokes (the 1 and 5 in the food figures), the "Saved" toast stretched into a tall box over the pad, and they asked for "some sort of big though contained celebration done game style after completing a day". Fixed: Bodoni now always uses its sturdy optical size (`font-optical-sizing: none` on `html`); the toast rule for Today (`html:not(.sheet-open) body.fab-on:not(.np-on) .toast`) no longer fights the pad's top placement (both `top` and `bottom` were set). Added `celebrate()` (see DESIGN.md, Motion). Next: the owner's verdict on round 1.
- **2026-11-30, chat 2 (first pass done, waiting for the owner's verdict on the phone).** Bundled Bodoni Moda and Schibsted Grotesk (variable, latin, in `android/assets/fonts/` and `fonts.css`; Saira Condensed and Figtree files stay because `tools/make_icon.py` and the launch screen use Saira). New colour tokens on `:root` from DESIGN.md, with the old names (`--bg`, `--surface`, `--sunk`, `--muted`, `--line`) kept as aliases so the chat-3 screens still work; `.paper` remaps the tokens to print colours for anything on paper (the day sheet, every `.sheet`). `MainActivity` background colours now match the new wall (`#F4F4F2` / `#141518`); no other native change. **Today:** the old header is hidden on Today (`body.on-today`); `daySheetHTML()` draws the binding strip, the paper sheet (date, backup dot, gear, Bodoni day number, "4 tasks to make it a red-letter day"), the block (`--h` = days left, about 20 px at the start) and "‹ Sunday / Tuesday ›"; `hundredHTML()` the squares and "7 red-letter days running" (replaces `streakHTML()`, deleted). The red-letter moment: `sheetRed[date]` remembers what each sheet showed, so only a day that just became complete gets the 900 ms red wipe (`redRun`/`runRed()` after the redraw, one "confirm"). Everything below is a printed grid of `.pg` rows (82 px label column; **don't name a class `.r`**, the barbell plates and Progress use it). Coach is a row (`.coach-card.coach-row`; the Stats coach card still has the old look for chat 3), food rows have a Bodoni figure and a bar with a range bracket (`foodBoxes()`/`paintFood()` rewritten, fill scaled with `scaleX`), tasks have the square box in the label column with a white square-capped tick (`TICK`; `tickPop` pops only the one just ticked), weight and the workout card are rows, one-time cards and the restore card are rows labelled via `data-l`. Tabs are words only, + is a square "+ Workout" block, the pad and toasts are square, toasts sit above + Workout on Today. **Workout sheet:** paper with a perforated top (CSS mask), no grab handle, title in Bodoni; rows have a 70 px label column (group and "1 of 3" on the first row, "Set 1" on set rows; `exBlock(e, w, lab)`); the current set is printed in reverse; the remote shows weight and reps as big Bodoni figures with − / + under them (`dockVal()`; class `dv-w`/`dv-r`), Done and Finish are red (`.btn.done`), ▼ and "over" are ink, never red. Breakdown restyled (marks as squares, new best as a yellow highlighter). Reworded the " · " lines I touched ("1 of 5 exercises started, 2 sets logged", "3 sets, best …", "From Samsung Health, checked …"). **Decided:** going to the previous or next day animates (`turnSheet()`: the sheet settles in from above going back, from below going on, 200 ms, off under reduced motion); over the calorie range the bar turns ink and runs past the bracket, and the line says "350 kcal over your range" (written into DESIGN.md). Tested with Playwright at 412×915 and a fake bridge, light and dark and reduced motion, no page errors, plus a full workout run (pad, hold timer, add, rename, remove, finish, breakdown, reopen) that saves the same data as before. Not checked on screen: Try heavier, the cable lb/kg toggle, the rename "Everywhere?" question, a first-ever day type, Start another round sheet, coach download/error states, the restore card, the Samsung Health permission link; their styles follow the same rules but need a look. Test page for the owner: see the newest chat message (private Artifact with made-up data). **Next:** the owner's verdict on the phone, fixes, then tick the rest of Today and the workout sheet; then chat 3.
- **2026-11-30, chat 1 (done).** The owner picked round two of the Calendar direction ("I like everything for now") and asked for a coach with more character: "not a drill sergeant, but an eloquent advisor". Wrote `DESIGN.md` (idea, surfaces, colour tokens and meanings, type, grid, marks, charts, motion, words, coach voice, and a table of how each current piece translates). Gave the coach its character in `app.html`: `COACH_VOICE`, shared by the Today note, the Stats notes and the first hello, new `VIBES` and `INTRO_FALLBACK`. Tested that the prompts build with a fake bridge and no page errors; the real wording from Gemini Nano can only be checked on the owner's phone. Next: chat 2 (Today and workouts) restyles in this design, starting with the fonts (bundle Bodoni Moda and Schibsted Grotesk), the colour tokens, the day sheet and the hundred, then the workout sheet and remote. Still open for chat 2: whether going to the previous day animates as a page turned back, and how "over the range" reads now that red means done (DESIGN.md says ink).
- **2026-11-30, chat 1 (in progress).** Took 412×915 screenshots of the current app with made-up sample data, and added the missing features to the list above (update banner states, restore toasts, coach states, rename/discard details, empty states, Settings row states and more). Made three directions as mockups, each with Today, the workout remote and Stats → Sleep in light and dark; sources in `design/mockups/`, published as private Artifacts: A Logbook (ruled ledger paper, ink, tally marks, highlighter for bests) https://claude.ai/artifact/PoSzRrHH7mwPsUYTjmn5ex, B Plate rack (stamped steel, stencil numbers, food loaded as discs on a sleeve, bolts for the streak) https://claude.ai/artifact/7EtjjqPjArGG2djFNCASdo, C Wall calendar (100 squares crossed off in red, strict print grid, huge day number) https://claude.ai/artifact/L5BPkCDPqrAw4s2h92n7Nc. The owner liked C (Calendar) best but found it not special enough, with the dark mode too plain, and asked to learn from the best progress trackers and premium apps. Round two, `design/mockups/mock-calendar2.html`, https://claude.ai/artifact/2Y6JXmYUiEKQzVcac1fWgd, "Red-letter days": a tear-off day calendar sheet with a huge Bodoni Moda day number, a block that thins as days pass, the number inking red when every task is done (red-letter day), red squares in the hundred; dark mode keeps the paper sheet light in a dark room. Borrowed: one hero per screen (Oura), a reward for a whole day (Streaks' gold days), a real-world convention done properly (Flighty's airport boards). Next: the owner's verdict on round two, then `DESIGN.md`.
- **2026-11-30, setup.** Made this branch, this plan and feature list, the `ui-unslop` skill and a repo copy of `unslop`. Nothing in the app has changed yet. Next: chat 1 (direction). The owner's words: "make it anew, with similar features… so it no longer resembles AI clichés", and it should steer away from cliché UI elements, not only cliché text. The owner likes the current look, so a direction that keeps the bumper-plate colours (with their meaning) is fine to offer, as long as it doesn't look like the usual kit.
