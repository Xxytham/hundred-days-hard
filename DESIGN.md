# Design: Cross it off

The chosen direction for the redesign (picked by the owner in chat 1, 2026-11-30). Every screen follows these rules. When something isn't covered here, ask what a tear-off wall calendar printed with care would do, then add the answer to this file.

Reference mockup: `design/mockups/mock-calendar2.html` (published at https://claude.ai/artifact/2Y6JXmYUiEKQzVcac1fWgd). The earlier directions in `design/mockups/` were not picked; don't borrow from them unless this file says so.

## The idea

A **tear-off day calendar** on the wall: one sheet per day, its number printed huge, a binding strip on top and a block underneath that gets thinner as the days go. Behind it, a **100-square wall chart** where each finished day is filled in.

A day where every task is done gets **crossed off**: one stroke of red marker through its number on the sheet, and its square turns red in the hundred. That is the app's one reward. Red means "done", nothing else. (Chat 1 called this a "red-letter day"; the owner dropped that name in chat 2.)

What it borrows from apps that do this well:
- One hero per screen (Oura, Whoop): on Today, the day number; in the workout remote, the weight; in Stats, the section's headline figure.
- A reward for a whole day, not every tap (Streaks' gold days): crossing the day off.
- A real-world convention done properly (Flighty's airport boards): paper, binding, perforation, print, all drawn with care rather than suggested.
- A dark mode with its own idea: the room goes dark, the paper sheet stays paper.
- Feel: keys give under the thumb, ticks pop in, each paired with a buzz.

## Surfaces

There are only three kinds of surface:

| Surface | Token | What it is | Used for |
|---|---|---|---|
| **Wall** | `--wall` | The room the calendar hangs in | The page background. Most content sits straight on it, grouped by rules and the label column, never in cards. |
| **Sheet** | `--sheet` + `--grain` | A sheet of calendar paper, with a faint grain | Today's day sheet, and the workout sheet (a torn-off page, with a perforated top edge). Nothing else. |
| **Square** | `--sq` | One square of the hundred | Empty squares in the hundred and the heatmaps, task boxes, number-pad keys, unfilled bar tracks. |

The day sheet sits on the **block**: a stack of hairline page edges whose height stands for the days left (about 13 px at day 34 of 100, down to a single edge on the last day).

No other containers. No cards, no rounded panels, no shadows except the faint one under the block.

## Colour

Bumper-plate colours keep their meanings, red now means "done", and the neutrals come from paper and print.

| Token | Light | Dark | Means |
|---|---|---|---|
| `--wall` | `#F4F4F2` | `#141518` | Page background |
| `--sheet` | `#FFFFFF` | `#DCD8CF` | Calendar paper. In dark mode it stays a dimmed paper colour: the room is dark, the sheet is still paper |
| `--sheet-ink` | `#121212` | `#141414` | Print on the sheet (same in both themes, because the sheet is paper in both) |
| `--sheet-dim` | `#6B6B6B` | `#5E5B55` | Secondary print on the sheet |
| `--sheet-edge` | `#E3E1DC` | `#A9A49A` | Page edges in the block, rules on the sheet |
| `--ink` | `#121212` | `#ECEAE5` | Text on the wall |
| `--dim` | `#63666A` | `#9A9893` | Labels in the label column, units, secondary lines. Used sparingly |
| `--hair` | `#DEDDD9` | `#2A2B2F` | Hairline rules between rows |
| `--sq` | `#EAE9E5` | `#22242A` | An empty square |
| `--bind` | `#1A1A1A` | `#050505` | The binding strip |
| `--red` | `#D4202C` | `#FF4B4B` | **Done.** A day crossed off (the cross on the day number, its square, the streak), a ticked task, the Done and Finish buttons, the active tab and section marker. Never for errors, warnings or "over". |
| `--blue` | `#1D4FD8` | `#6E95FF` | **Not there yet / the thing you're editing.** Calories under the range, a night under the sleep goal, the selected number in the remote, the pad's Next key |
| `--green` | `#12804A` | `#3CC783` | **Goal met.** Calories in range, protein reached, sleep goal met, a lift that went up (▲) |
| `--yellow` | `#F5C518` | `#FFD23F` | **A new best.** Drawn as a highlighter stroke under the words (`linear-gradient` from 55% down), never as a fill or a badge |
| over / down | `--red` is taken | | "Over a limit" (calories over the range, sodium over) and "a lift went down" use **ink with a strike or ▼**, not red. Over-the-range calories: the bar's fill switches to `--ink` and runs past the range bracket. Decided in chat 2: the figure stays ink and the line under the coach says "350 kcal over your range", with "So far" in the label column. |

Partly done days in the hundred are `--red` mixed 28% into `--sq`. Partly filled task boxes (self-ticking tasks on their way) fill from the bottom with `--red` mixed 30%, so "almost a tick" reads as almost red.

The grain is an inline SVG `feTurbulence` at 5% opacity on sheets only, never behind small text on the wall.

## Type

- **Bodoni Moda** (Google Fonts, weights 500 to 900, optical size axis, always at its sturdy text cut: `font-optical-sizing: none` on every element, because the `font` shorthand resets it, because at big sizes the display cut's hairlines vanished on the owner's phone, the 1 and 5 first): the calendar's numerals. The day number (168 px on Today), headline figures (calories, the remote's weight and reps, Stats headlines, the streak count, sleep stage times), and the big words on sheets ("Push day"). Numbers only or a very short title. Never for sentences.
- **Schibsted Grotesk** (400 to 900): everything else, including working numbers inside sentences, lists, set rows ("190 × 8") and the number pad keys, because they must be read fast.
- Bundle both in `android/assets/fonts*` and `tools/wrap_page.py` like the current fonts, so the APK works offline. Saira Condensed and Figtree go once nothing uses them.

Sizes (four, plus the hero):

| Role | Face | Size / weight |
|---|---|---|
| Hero number (day, remote weight) | Bodoni Moda | 168 px / 900 on the day sheet; 76–88 px elsewhere |
| Figure (calories, weight, stats headline) | Bodoni Moda | 32–56 px / 800 |
| Title (sheet title, sections) | Bodoni Moda 800 for a sheet title; Grotesk 800 21 px for an exercise | |
| Body | Schibsted Grotesk | 16–17 px / 400–500 |
| Label column, units, captions | Schibsted Grotesk | 13–14 px / 500–600, `--dim` |

Sentence case everywhere. No tracked capitals, no eyebrows above headings. Nothing below 13 px.

## Layout and grouping

- **The printed grid.** Below the sheet and the hundred, content is a two-column grid: an 82 px **label column** (Coach, Still to go, Calories, Protein, Weight) and the content column. Rows are separated by `--hair` rules. Tasks use the label column for their box. Inside the workout sheet the label column is 70 px (Chest, Set 1, Set 2).
- 14 px side gutter inside the screen (16 px safe-area minimum on the page).
- Every screen has one thing that's clearly biggest (see "One hero" above). If two things tie, shrink one.
- The score of the head to head is pinned to the top of the screen, like a scoreboard: you left, them right, the leader's side in ink. Fixed sides, so it reads without names.
- The bottom bar has three places, as plain words on a 1 px `--ink` rule: Now, Leaderboard, History. The one you're in is heavier with a short red bar on the rule above it. No icons.
- **Now holds only what today still needs**, each thing said once with how much of it is left; done things leave the list. Everything that's been lives in History, a first page that fits the screen and a page of its own per subject, in parts when it's long. No page scrolls without end. The one button that matters runs along the bottom, by the thumb. (v1.9-beta.10; the owner: "does more with less, but still makes the user feel sophisticated".)
- Section switchers (Stats sections, Push / Pull / Legs) are words in a row on a rule, the active one heavier with a red bar under it. Not pills, not tiles.

## The leaderboard's objects

Everything on the Leaderboard is a thing you could pick up, drawn with one light from above and in front:
- **Two pads of paper** on a wire binding, a week's score each. You are always on the left, they are always on the right. Whoever's behind is printed in grey.
- **One real bar.** The day on show, loaded: your plates on the left, theirs on the right, each as wide as its points, and it tips to whoever is ahead. Rubber plates turned round (their edges curve, their inner face shows a little, the hub is steel), a knurled grip, a bolt it turns on. Red = a task done, black = a workout, yellow = a new best, and an outline = still on offer. The black and yellow plates have their name moulded into them, so nothing has to explain them; the red ones are counted underneath.
- **Seven small scales**, one a day, the same bar in small. The side that lost the day is in shadow.
- **The belt**: saddle leather with cream stitching and a brushed steel plate. The holder's pad wears it. Its tally marks are the weeks they've had it. Close up it hangs down the page with a steel plate riveted on for every week, the best one in brass. Brown means the belt and nothing else.
- **The stamp**: a cheer. A name in a double frame and the date, in red ink that didn't take everywhere. It comes down as a heavy steel block, the page jolts, the block lifts, and the print stays for good.
- **Slips of paper** for what someone did, with room for the stamp.
They're objects: no glow, no gradient that isn't light on a material, and small radii only where the real thing has them.

Numbers are for scores, pictures for everything else. If the bar already says it, don't print it again.

The counter (push-ups and holds) is the same idea in its own black room: a stack of lit red bands that fills the screen up to your best, and gold past it. Its small mark, four red bands with a gold one on top, is on every button that opens it.

## The bar in the workout log

The bar in the workout log is the same idea in the round: steel and rubber under one light from above, a number on each plate, seen a little from its end. Its plate colours are weights, nothing else. Gold on the plates means a new best, for as long as it takes to see it.

## Corners and edges

Square. Paper and printed squares have no radius. The only round things are the backup dot and the check strokes. Edges come from the calendar: a **binding strip** on the day sheet, a **perforated edge** (a row of small half-circles, `radial-gradient`) where a sheet was torn, and the **block** of page edges. Borders are 1 px rules; buttons that aren't squares (− / + steppers) have a 1 px `--ink` outline.

## Marks

These are the app's own marks. Use them instead of icons.

- **The day number**: Bodoni, printed on the sheet, always in ink. A finished day is struck through with one rising stroke of red marker (`.xmark`, drawn left to right with `stroke-dashoffset`; instant under reduced motion). No other words say it's done.
- **A square**: one day. Empty `--sq`, red for a day crossed off, faded red for a partly done day, outlined in `--ink` (2 px) for today, filled by value colour in heatmaps.
- **A tick**: a square box that turns red with a white square-capped check stroke popping in (scale 0.6 → 1, 200 ms).
- **The block**: days left, as stacked page edges.
- **▲ ▼ =**: changes. ▲ green when up, ▼ in ink when down, = in `--dim`. No chips or arrows in circles.
- **Highlighter**: a new best, in yellow under the words.
- **The barbell loader** for the coach stays (it's about the app), restyled in ink and red.
- Glyphs that are unavoidable (gear, ⌫, ✕, •••) are drawn as thin 1.6 px ink strokes, square caps. No icon sets, no emoji, no sparkles for the coach.

## Numbers

- Hero and figure numbers are Bodoni Moda with lining figures; working numbers in rows and sentences are Grotesk with `font-variant-numeric: tabular-nums` where they line up in columns.
- Units sit small after the number in Grotesk (`203.6 lb`, `6h 59m` with h and m at half size in the Stats headline).
- Keep thousands separators (1,340). Ranges use an en dash (2,200–2,400).
- A number deserves size only when it's the answer to "how am I doing today". Everything else stays body size.

## Charts

- Every chart is the same object: the days as a ruler along the floor, a short red bar over the one you're on (the mark the bottom bar uses), the goal drawn into the picture, heavy marks and nothing else. No grid, no scale, no legend. The highest and lowest are written at their places; every other number is read with a finger, on the big figure above.
- A day's total is a dim column with its top lit in what it came to. A measurement is a dot, with one heavy line through the middle of them all.
- A goal's steps go up to the right. Climbed = red with a lit edge, next = an outline, later = dim.
- One short line under a picture. What needs explaining sits behind a ? in an outlined square.
- Something to press is a printed key, a whole row, or an arrow in place. Never an underlined word.

## Motion

The rules in `CLAUDE.md` (Design → Motion) still hold: only in answer to a tap, short, small, transform and opacity only, off under reduced motion. In this direction:

- **Crossing off the day** (the one big moment; the owner asked for "big though contained, game style"): on the tap that finishes the last task, a red marker strikes the day number through in one stroke (210 ms, a buzz as it lands), then the sheet jolts, about 28 scraps of calendar paper burst from the middle of the line and fall, and the streak number and today's square punch up (`runRed()` → `celebrate()`). All of it stays inside the day sheet and takes about 1.5 s; the line stays for the rest of the day. Reduced motion: the line just appears, with one buzz.
- Number-pad keys and buttons press in (`scale(0.96)`, 90 ms), felt as the finger lands. **Every tap answers in the hand, a page as two beats, heavy things as a thud** (`docs/feel.md`). Sounds are for four moments only.
- A tick pops in (200 ms); a box filling for a self-ticking task keeps the 700 ms count-up the owner likes.
- Food bars keep the 700 ms count-up (number, `clip-path`, colour).
- Tabs and sheets as now (slide 200 ms, sheet rises).
- Moving between days (decided in chat 2): the new sheet settles in, from about 10 px above with a 1.2° tilt going back (a page put back on the pad), from just below going on. 200 ms, transform and opacity, off under reduced motion.

## Words

Follow the `unslop` skill and the Words rules in `CLAUDE.md`. In this direction:
- The calendar gives the app its words: "crossed off", "6 days crossed off in a row", "4 tasks to go", "Every task done". Don't stretch the metaphor further than that (no "tear off", "page" puns in labels).
- Labels name the thing: Calories, Protein, Weight, Coach, Still to go.
- One short sentence beats a line of counts.

## The coach's voice

The coach is an **eloquent advisor**: a seasoned mentor who has walked many people through a hundred hard days and talks to them as an equal. Warm, unhurried, a little wry. Specific praise, suggestions rather than orders, one well-placed image or turn of phrase per note. Never a drill sergeant, never a report. No gym slogans, no exclamation marks.

This lives in `COACH_VOICE` in `app.html`, shared by the Today note, the Stats notes and the first hello (whose moods come from `VIBES`). Change the coach's character there, not in each prompt. The facts, picks and rules about numbers are unchanged.

Visually the coach is not a card: its note sits in the printed grid with "Coach" and the time in the label column, numbers in bold. No avatar, no sparkle, no gradient edge.

Since v1.1 the coach writes for the part of the day (morning, afternoon, evening, night, plus a workout just finished), and the zone says which beside "Coach" ("Morning", "After your workout"). The note ends with what's left today as one more sentence, in the note's own type with the numbers in bold: "Still to go today: 1,517 kcal, 134 g of protein, 1,378 steps, a lift and 3 tasks." (v1.1 drew these as a grid of Bodoni figures; the owner found it lopsided and slow to read: working numbers in a sentence are Grotesk.) The model never writes these numbers; they're worked out on every redraw, so they're never stale. Only a task ticked by hand moves them: its count rolls down, or the phrase strikes through and the sentence closes up, and the tapped row stays where it was on screen. Before the morning starts the zone says only "Your morning note comes when you wake up."

## The crossed-off note (a deliberate exception)

When every task is ticked, the coach writes a note of its own, and for that note only the rules above bend on purpose, because it's the day's one big reward (the owner asked for "a special dopamine hit when all goals are hit"):
- It starts once the glide up and the stroke have played, so you see it begin.
- The four plate colours run along the top of the coach zone (red, blue, green, yellow, as bands) while it writes, then stay still there for the rest of the day.
- It types like code: a monospace face (`--code`, the phone's own), a prompt line "> day 34 of 100, every task done", a block cursor, and each new character lit in a plate colour for a moment before it settles to ink.
- A light tick as it starts, a confirm buzz as it ends.
- Later notes that day keep the monospace face and the bands; the meta says "Crossed off".
- Reduced motion: still bands, no colour trail, no blinking, the text appears at once; the buzzes stay.
This is the only place a third typeface or colour-as-celebration appears. Don't spread it.

## How the current pieces translate

| Now | In this design |
|---|---|
| Day counter ring with gear | The day sheet: Bodoni day number, "Day of 100", gear glyph in the sheet's corner (tapping either opens Settings) |
| Date and backup dot | Top line of the sheet: "Monday, 30 November" and the dot |
| Day nav ‹ › | "‹ Sunday" and "Tuesday ›" under the block |
| Streak with last 7 days | The hundred (20 × 5 squares) and "6 days crossed off in a row" under it |
| Coach card | Coach row in the printed grid |
| Food boxes | Calories and Protein rows: Bodoni figure, aim on the right, a thin bar with the range bracket. Tapping the figure opens the pad, as now |
| Daily tasks | Rows with a square box in the label column |
| Body weight | Weight row with a Bodoni figure |
| + button | Gone since v1.10: tapping Now slides up the training sheet |
| Workout sheet | A torn-off sheet (paper, perforated top), title in Bodoni |
| Current set | The row printed in reverse (ink background, paper text) |
| Remote | Bodoni weight and reps with a blue underline on the selected one, square − / + steppers, the pad as squares, + Set and a red Done |
| Stats tiles | Section words on a rule; the section's headline figure; the hundred as a heatmap or a plain line; stage times as a three-column row |
| Toasts | A strip of `--ink` with paper text, square, no icon; Undo in bold |

## Review

Before showing the owner anything, run the `ui-unslop` review pass on 412×915 screenshots in light and dark, and check that each new element traces back to a rule in this file.

## Today in zones (owner feedback, chat 2)

The owner found one long list of "rule, label, rule" flat: "no way to feel like you have entered a different space". So Today is built from zones, each its own kind of space, each opening with its name in Bodoni (`.z`, `.z-head`):
- **Coach** on the wall, the note at 18 px.
- **Food** on a tinted band (`--sq`) that runs to both screen edges: the line of what's still to go, then Calories and Protein side by side.
- **Tasks** on a sheet of paper with a perforated top (`.paper`), "3 of 6" in the corner.
- **The workout** printed in reverse (`.rev`: `--rev`/`--rev-ink`, set on `:root`).
- **Weight** on the wall.
This replaces "no cards" for Today: these are surfaces from the calendar's world (wall, band, paper, reversed print), not rounded cards.

The day sheet's top: the weekday in bold, then the date; beside the number, one small square per task that fills red as it's done. The green backup dot is gone (the owner called it an AI cliché): nothing shows while backups are fine, and "Backup due" (yellow underline) or "Back up now" appears by the date when one is due. Same on the other tabs' header.

## The counter
Whatever the phone counts or times live happens in a room of its own, and deliberately isn't a calendar page: black in both themes, no paper, no Bodoni, one white number in Schibsted Grotesk at its heaviest, as big as the width allows, because it's read from a push-up. Every rep lays a band across the full width from the floor; the top is your best. Red is done, gold is past your best. A line of words sits on a black band of its own, clear of the seams. A finished set always fills the screen: nobody reads how far they fell short. Past the best, every rep gets a celebration, each different; the light in them is part of the design (a dark top edge, and calm versions for phones that count by light).

The figures are one person drawn from joints, seen from the side: on the page before a set, and in the squares on the training sheet, which are small windows into the black room.

**Party** is that room with a colour per player: whole screens in their colour with their name as big as it goes, others as lines you cross and snap, the standings as full-width bands. Eight fixed colours, told apart by everybody. No places, no podium, no "lost": the end is one name, then something good about each of the others and what they did together. On everyone's own phone each phone lands as a band while they connect, the others' lines climb your screen as they count, and every phone counts in, goes and celebrates at the same moment.

**The test** is that room with a colour for each thing you do. You rest by watching the next one's colour rise. At the end the years come off one at a time, each lying down as a band, until yours is left. It's never compared with your age unless it's younger.

## Onyx (v1.9)

A theme picked in Settings, Look and feel, for OLED screens. The wall is #000000, so its pixels are off. It breaks one rule of dark mode on purpose: the paper doesn't stay paper. The day sheet, the tasks and the workout room are black too, a hair lighter than the wall (#0B0B0C) with thin edges, printed in light ink. Colours keep their meanings. Light blocks are kept for the one thing to press (Next, + Workout) and what's selected. The marker line is laid on plainly instead of multiplied, which would vanish into black.

## The head to head

What someone gets in two seconds: who's ahead (the pads), today's fight (the big bar), how the week went (the seven small ones). All of it fits the first screen at large text. Slower: the week's contest and what each of you did, to cheer. No links: the pads open how points work, the belt opens itself, a day goes on the bar.

What's at stake is one printed line, "Loser" and an empty rule to write on. Agreed, it becomes a slip of paper. On Monday the loser's name is stamped on it.

The clock has no words with it; on Sunday evening it grows to the width of the screen. Pairing shows one thing at a time, and the number fills the screen. The winner's screen is the one place the whole ground is red: the belt comes across from their side to yours (or is pulled at and kept), and the week is cut into its plate.

Motion here answers news. On opening, only what's new since you last looked moves: those plates slide on, the bar tips, the pad's page turns. Nothing new, nothing moves.

## Fewer boxes (v1.10, Titanium)

The owner found Now full of "square buttons and boxes all similar looking". So: a box only where something is pressed or ticked, or where it's a real sheet of paper. On Now that leaves one sheet (the day), the tick boxes and nothing else: the week is plain numbers with a mark under today, the list sits on the wall under a rule, an update is a line of text, and there's no button along the bottom.

Choosing among a few things (what to train, which page of Settings) is a short list of names in Bodoni at 32 px with a thin rule between them, one short fact on the right, the whole row to press (`.tr-row`). No icons, no arrows, no boxes, no plus sign, and never the word "Log" on a button. The one that's going has a red mark in front.

The training sheet rises from behind the bottom bar, by the thumb, and the mark over Now is a small arrow that says so: up when there's something to open, down when it's open. Nothing else hints at it, apart from one line until it's been used once.

One picture means one thing on a screen: the score for the week is on the binding, and only there. Bars and plates, whose length reads as points, live on the Leaderboard (v1.10.1). The coach's note is short enough to show whole; it never folds.

## Outside the app (v1.10)

The widget, the notifications and the download page belong to the same world:
- **Widget:** Now in small. The binding with the score, the day number, a square per task, what's left with boxes that can be ticked. In the app's theme.
- **Notifications:** one object each, drawn as a thing: a pad with the number and a tick in marker (a goal), the day's sheet with the marker beside it (every task done), a torn-off slip with boxes (the evening), a new sheet with a turned corner (an update). Paper is always paper there, whatever the phone's panel looks like. One red: the marker. Ink instead of red when it's over. Words beside it, never on top of it, and no more than before. Check them as the phone draws them, never with the app's theme.
- **Download page:** black, one screen, nothing to scroll. The name, a real picture of the app on a phone, one button. The steps come after the tap.

## The note on top (v1.12)

When the app has something to say that needs a tap (an update, notifications that can't get through), it says it as a notification of its own: a block a shade off the wall (`--note`), the app's icon, the thing's name in Bodoni, a short line under it, one solid button. It comes in from above the day sheet and the page makes room, so it covers nothing. One at a time, only on Now. It can be swiped to the side. No links for things that matter: a button.

## Held, not tapped (v1.11)

What can't be undone with one tap, or would end something by accident, is held: the button says so ("Hold to finish"), and the red runs across it from the left for 700 ms with the label turning white as it passes. Letting go lets it run back. The same idea as holding a set to remove it (550 ms, a red line under the row). Use it for ending a workout and removing a set, and for nothing that's done often.
