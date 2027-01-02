# Design: Cross it off

The look the owner picked (2026-11-30). Every screen follows it. When something isn't covered here, ask what a tear-off wall calendar printed with care would do, then add the answer to this file.

**It should feel expensive and sophisticated, never plain.** Fewer boxes and fewer words leave room for things made with real care: paper, steel, leather, ink, light. A screen that's only become emptier or simpler isn't finished, and neither is one with big childish buttons.

## The idea

A **tear-off day calendar** on the wall: one sheet per day, its number printed huge, a binding strip on top and a block underneath that gets thinner as the days go. Behind it, a **100-square wall chart** where each finished day is filled in.

A day where every task is done gets **crossed off**: one stroke of red marker through its number on the sheet, and its square turns red in the hundred. That's the day's reward; beating your best, a cheer and a win have their own. Red means "done", nothing else.

What it borrows from apps that do this well:
- One hero per screen (Oura, Whoop): on Now, the day number; in the workout, the weight; on a page of History, its headline figure.
- Rewards for things that were earned, not for every tap (Streaks' gold days): crossing the day off, a new best, a win.
- A real-world convention done properly (Flighty's airport boards): paper, binding, perforation, print, all drawn with care rather than suggested.
- A dark mode with its own idea: the room goes dark, the paper sheet stays paper.
- Feel: keys give under the thumb, ticks pop in, each paired with a buzz.

## Surfaces

There are only three kinds of surface:

| Surface | Token | What it is | Used for |
|---|---|---|---|
| **Wall** | `--wall` | The room the calendar hangs in | The page background. Most content sits straight on it, grouped by rules and the label column, never in cards. |
| **Sheet** | `--sheet` + `--grain` | A sheet of calendar paper, with a faint grain | The day sheet, sheets that rise over the page: things that are paper. Never a box round a section. |
| **Square** | `--sq` | One square of the hundred | Empty squares in the hundred and the heatmaps, task boxes, number-pad keys, unfilled bar tracks. |

The day sheet sits on the **block**: a stack of hairline page edges whose height stands for the days left (about 13 px at day 34 of 100, down to a single edge on the last day).
**Fire on the red edge (v1.32).** While the day's on, the red of the block burns, quietly: heat creeps along the pages to where the red ends, a warm tip there, the lowest of flames over its top. Mostly red, orange only at the tip and in what runs, near white only for a moment; the pages stay lines. It grows with the days in a row, and the whole edge burns once the day is crossed off. It's the one thing that never stops moving, so it stays small: nothing else gets fire of its own.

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
| `--red` | `#D4202C` | `#FF4B4B` | **Done** (and your own line on the Leaderboard, nowhere else a person). A day crossed off (the cross on the day number, its square, the streak), a ticked task, the Done and Finish buttons, the active tab and section marker. Never for errors, warnings or "over". |
| `--blue` | `#1D4FD8` | `#6E95FF` | **Not there yet / the thing you're editing.** Calories under the range, a night under the sleep goal, the selected number in the remote, the pad's Next key |
| `--green` | `#12804A` | `#3CC783` | **Goal met.** Calories in range, protein reached, sleep goal met, a lift that went up (▲) |
| `--yellow` | `#F5C518` | `#FFD23F` | **A new best.** Drawn as a highlighter stroke under the words (`linear-gradient` from 55% down), never as a fill or a badge |
| over / down | `--red` is taken | | "Over a limit" (calories over the range, sodium over) and "a lift went down" use **ink with a strike or ▼**, not red. Over-the-range calories: the bar's fill switches to `--ink` and runs past the range bracket. The figure stays ink. |

Partly done days in the hundred are `--red` mixed 28% into `--sq`. Partly filled task boxes (self-ticking tasks on their way) fill from the bottom with `--red` mixed 30%, so "almost a tick" reads as almost red.

The grain is an inline SVG `feTurbulence` at 5% opacity on sheets only, never behind small text on the wall.

## Type

- **Bodoni Moda** (Google Fonts, weights 500 to 900, optical size axis, always at its sturdy text cut: `font-optical-sizing: none` on every element, because the `font` shorthand resets it, because at big sizes the display cut's hairlines vanished on the owner's phone, the 1 and 5 first): the calendar's numerals. The day number (168 px on Now), headline figures (calories, the weight and reps in a workout, History's headlines, the streak count, sleep stage times), and the big words on sheets ("Push day"). Numbers only or a very short title. Never for sentences.
- **Schibsted Grotesk** (400 to 900): everything else, including working numbers inside sentences, lists, set rows ("190 × 8") and the number pad keys, because they must be read fast.
- Bundle both in `android/assets/fonts*` and `tools/wrap_page.py` so the APK works offline.

Sizes (four, plus the hero):

| Role | Face | Size / weight |
|---|---|---|
| Hero number (day, remote weight) | Bodoni Moda | 168 px / 900 on the day sheet; 76–88 px elsewhere |
| Figure (calories, weight, a headline in History) | Bodoni Moda | 32–56 px / 800 |
| Title (sheet title, sections) | Bodoni Moda 800 for a sheet title; Grotesk 800 21 px for an exercise | |
| Body | Schibsted Grotesk | 16–17 px / 400–500 |
| Label column, units, captions | Schibsted Grotesk | 13–14 px / 500–600, `--dim` |

Sentence case everywhere. No tracked capitals, no eyebrows above headings. Nothing below 13 px.

## Layout and grouping

- **Rows on a rule.** Content sits on the wall in rows separated by `--hair` rules, the name on the left and what's left or how much on the right.
- **What ticks itself isn't a row** (v1.33): a strip of up to three, name, number, thin bar, blue till it's there, then red. Rows are what you do. A thing with a figure to read goes in a strip, a thing to do in a row.
- **Two things joined** (a superset, v1.33) are two boxes with a line between them, the one it's about lit.
- 14 px side gutter inside the screen (16 px safe-area minimum on the page).
- Every screen has one thing that's clearly biggest (see "One hero" above). If two things tie, shrink one.
- The scores of the week are printed on the day sheet's binding, and scroll with it: everybody's name and number, the leader first and in ink; with two, "3 days left" is between them, and a clock in the last 48 hours. Points come up in the name's place, in red, beside the number that's counting: nothing is ever laid over the date or a row.
- The bottom bar has three places, as plain words on a 1 px `--ink` rule: Now, Leaderboard, History. The one you're in is heavier with a short red bar on the rule above it. No icons.
- **Now holds only what today still needs**, each thing said once with how much of it is left; done things leave the list. Everything that's been lives in History, a first page that fits the screen and a page of its own per subject, in parts when it's long. No page scrolls without end. No button along the bottom: tapping Now again brings up what you can train, by the thumb. (v1.9-beta.10; the owner: "does more with less, but still makes the user feel sophisticated".)
- Switchers between parts of a page are words in a row on a rule, the active one heavier with a red bar under it. Not pills, not tiles.

## The leaderboard

Since v1.22 it's an instrument, not a scoreboard: moderate type, exact numbers, hairlines, almost no colour (the owner, to the first drawings: "very christmassy so far, and basic with big bold text, maybe we make it more dialed?").
- **One chart, a line each**, straight from one day to the next, going on in dots to what's likely. Nothing else is drawn as a picture there.
- **Red is you.** The one place red means a person: on everybody's own phone their own line, dull when behind, the app's red around level, and with a clear lead a hot wire that gives off light, its middle white. Everybody else is a grey. Never green beside it, never the points in colours.
- **Ink is ahead**: the highest score, the highest number in a row. Today, or the day looked at, is a short ink bar on the floor; a day looked at stands in a spotlight.
- **The spotlight**, over the day you pick. The owner: "like a dramatic spotlight that kicks on in big rooms in movies". Focused, from the day's mark on the floor up behind the scores to the top of the screen, warm white, dust hanging in it. It slams on once, out of the dark, too bright, then settles. After that it's wheeled from day to day like a heavy thing, in one piece, and lights what it passes (v1.27). The names on the lines ride in it: they drift to right beside their place, and once the light stands still they snap in, one after the other, and stop dead. Everything gets its brightness from the light and nothing else: no box, no edge, no lit piece of line that starts or stops by itself, nothing new at a line's end that looks like something to press.
- Scores stand in the middle of equal columns, the leader first, and trade places when that changes.
- **The stamp**: a cheer. A name in a double frame and the date, in red ink that didn't take everywhere. It comes down as a heavy steel block, the page jolts, the block lifts, and the print stays for good.
- **The end of a week** is one of the big moments: the chart over the whole screen, black in every theme, and if you won, your line on fire: a white front racing along it, flames, embers, sparks, the light of it on everything, and it settles into the page.

**The end of a round (v1.24)** is the biggest of them, and it's the app's own idea turned inside out: the number you've just crossed off comes apart into the days it was made of. Black in every theme. A square is a day and nothing else, no rings of progress, no confetti: white-hot as it lands, then the red of a day done; a day that wasn't is an empty place and stays one. The last one has its number on it, waits, and hits harder than anything else in the app. What it came to is set in the same rows as everywhere, under it.

**Training together (v1.20)** is one real bar, thin, over every page while the two of you lift: rubber plates and steel under one light, you on the left, them on the right, a plate for each finished set, a little apart for each lift, gold for a new best. It isn't a scoreboard: it says what each is doing now (a set for a moment, then the rest) and nothing else. It's the one thing that may stay over other pages, so it's quiet: nothing on it loops, only what's new moves, and their new best shines in it instead of filling the screen. Opened, the bar is large with both workouts under it, set by set. The end is one of the big moments: every plate slides on, faster and faster, the number climbs with them, and it all comes down at once. **With three of you (v1.22)** everyone has a bar of their own, loaded from the left, side by side in the same strip: the name in grey, what they're doing in ink over it. When there isn't room for both, the word "rest" goes, never the name. The page with everyone is one under the other, not three columns, because a lift's name needs the width.

The counter (push-ups and holds) is the same idea in its own black room: a stack of lit red bands that fills the screen up to your best, and gold past it. Its small mark, four red bands with a gold one on top, is on every button that opens it.

## The bar in the workout log

The bar in the workout log is the same idea in the round: steel and rubber under one light from above, a number on each plate, seen a little from its end. Its plate colours are weights, nothing else. Gold on the plates means a new best, for as long as it takes to see it.

## Corners and edges

Square. Paper and printed squares have no radius. The only round things are the ones that are round in life. Edges come from the calendar: a **binding strip** on the day sheet, a **perforated edge** (a row of small half-circles, `radial-gradient`) where a sheet was torn, and the **block** of page edges, which is also how much of the day is done. Borders are 1 px rules; buttons that aren't squares (− / + steppers) have a 1 px `--ink` outline.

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
- Units sit small after the number in Grotesk (`203.6 lb`, `6h 59m` with h and m at half size in a headline).
- Keep thousands separators (1,340). Ranges use an en dash (2,200–2,400).
- A number deserves size only when it's the answer to "how am I doing today". Everything else stays body size.

## Charts

- Every chart is the same object: the days as a ruler along the floor, a short red bar over the one you're on (the mark the bottom bar uses), the goal drawn into the picture, heavy marks and nothing else. No grid, no scale, no legend. The highest and lowest are written at their places; every other number is read with a finger, on the big figure above.
- A day's total is a dim column with its top lit in what it came to. A measurement is a dot, with one heavy line through the middle of them all.
- A goal's steps go up to the right. Climbed = red with a lit edge, next = an outline, later = dim.
- One short line under a picture. What needs explaining sits behind a ? in an outlined square.
- Something to press is a printed key, a whole row, or an arrow in place. Never an underlined word.

## Motion

`CLAUDE.md` (Design → Motion) has the rule: everyday motion is small and quick, the big moments get everything. In this direction:

- **Crossing off the day** ("big though contained, game style", the owner): on the tap that finishes the last task the page glides up to the day sheet, a stroke of red glass strikes the number through (320 ms), the sheet jolts and springs back, scraps of calendar paper burst from the line and fall (`crossNow()`, `celebrate()`; `docs/now.md`). It stays inside the day sheet; the line stays for the rest of the day.
- **Past your best, a cheer, a win, Party, the test:** full screen and all out; past your best it's you who moves it (`docs/counter.md`, `docs/head-to-head.md`).
- Number-pad keys and buttons press in (`scale(0.96)`, 90 ms), felt as the finger lands. **Every tap answers in the hand, a page as two beats, heavy things as a thud** (`docs/feel.md`). Sounds are for four moments only.
- A tick pops in (200 ms); a box filling for a self-ticking task keeps the 700 ms count-up the owner likes.
- Food bars keep the 700 ms count-up (number, `clip-path`, colour).
- A tab is simply there, as you left it. A page slides in (200 ms), a sheet rises. Parts of a page slide from the side they're on, and the red bar goes along.
- **Nothing jumps.** What has to make room glides there (200 to 240 ms), and what comes in comes out from behind it, never through it. A page that has to scroll by itself stops where something begins, so a header never cuts a name in half. A finger always hits what it saw.
- **Only what's new draws itself.** A line runs on from the last day you saw, today's square turns red as you look at the hundred for the first time since. Nothing new, nothing moves.
- An answer comes where you're looking: a weigh-in says "−1.3 since day 33" in its own row, not in a message over the list. What the screen already shows needs no message at all. One that's needed (Undo) lies just over the buttons at the bottom, never on a header or a clock.
- Moving between days: the new sheet settles in, from about 10 px above with a 1.2° tilt going back (a page put back on the pad), from just below going on. 200 ms, transform and opacity, off under reduced motion.

## Words

The Words rules in `CLAUDE.md`, checked by `bench/tests/words.mjs`. In this direction:
- The calendar gives the app its words: "crossed off", "6 days crossed off in a row", "4 tasks to go", "Every task done". Don't stretch the metaphor further than that (no "tear off", "page" puns in labels).
- Labels name the thing: Calories, Protein, Weight, Coach.
- One short sentence beats a line of counts, and a few words beat a sentence: "Hide leaderboard", not "Hide the leaderboard".

## The coach's voice

The coach is an **eloquent advisor**: a seasoned mentor who has walked many people through a hundred hard days and talks to them as an equal. Warm, unhurried, a little wry. Specific praise, suggestions rather than orders, one well-placed image or turn of phrase per note. Never a drill sergeant, never a report. No gym slogans, no exclamation marks.

This lives in `COACH_VOICE` in `app.html`, shared by the note on Now, the ones in History and the first hello (whose moods come from `VIBES`). Change the coach's character there, not in each prompt. The facts, picks and rules about numbers are unchanged.

Visually the coach is not a card: "Coach" in Bodoni on the wall with the part of the day beside it, then the note, whole, numbers in bold. No avatar, no sparkle, no gradient edge. It never lists what's left today: the list under it does.

## The crossed-off note (a deliberate exception)

When every task is ticked, the coach writes a note of its own, and for that note only the rules above bend on purpose, because it's the day's reward (the owner asked for "a special dopamine hit when all goals are hit"):
- It starts once the glide up and the stroke have played, so you see it begin.
- The four plate colours run along the top of the coach zone (red, blue, green, yellow, as bands) while it writes, then stay still there for the rest of the day.
- It types like code: a monospace face (`--code`, the phone's own), a prompt line "> day 34 of 100, every task done", a block cursor, and each new character lit in a plate colour for a moment before it settles to ink.
- A light tick as it starts, a confirm buzz as it ends.
- Later notes that day keep the monospace face and the bands; the meta says "Crossed off".
- Reduced motion: still bands, no colour trail, no blinking, the text appears at once; the buzzes stay.
This is the only place a third typeface appears.

## Goals: a date from the future (v1.21)

A goal is a day on the calendar that hasn't come yet, so it's drawn with the calendar's own things:
- **The next one is that day's sheet**, off the pad already. A row per goal under it, each with a ruler: red = today, a square at the day you'll get there (green in time, ink late), and **a ring of blue marker round the day you want**. Every ruler on the page has the same scale.
- **Blue ring = the day you want**, wherever it is: the ruler, the chart, the month it's picked from. It's drawn by hand and never quite closes. Nothing else is ringed in blue.
- One goal: the line so far, then dots to the goal, in a wedge as wide as it's unsure. The wedge is how the page says "about": never write it.
- **Closer** (after a lift's last set): the days between are torn off the pad, faster and faster, and the new date lands. **Reached:** today's sheet with the number on it, a thick green ring drawn round it in one go, and as it closes the days that weren't needed fly out at you and stay in the air. The one place where the marker is green. It's the calendar's biggest moment, so it's black in every theme, like the counter's room.
- "On pace for" = the day you'll get there; "by Feb 6" and "Goal date" = the day you want; "7 days early" and "9 days late" only beside both.

## The day sheet's top

The weekday in bold, then the date; under the sheet, the edge of the pages fills with red from the left, a part for each task (v1.29; two rows of red squares meant two different things). No status dots (the owner called the green one an AI cliché): nothing shows while backups are fine, and a small "Back up" key appears by the date when one is due.

## The counter
Whatever the phone counts or times live happens in a room of its own, and deliberately isn't a calendar page: black in both themes, no paper, no Bodoni, one white number in Schibsted Grotesk at its heaviest, as big as the width allows, because it's read from a push-up. Every rep lays a band across the full width from the floor; the top is your best. Red is done, gold is past your best. A line of words sits on a black band of its own, clear of the seams. A finished set always fills the screen: nobody reads how far they fell short. Two reps before your best the room turns into a shaft, see below.

**The shaft (v1.34)** is what lies past your best. A precise, heavy thing photographed in the dark: one material (cast, sanded, matte, off-white, a sharp chamfer), one lamp, hard and cut off by a gate so it lights a band and no more, and real weight. Your best is a plate across it with the number cut into it. You shove your number up; it breaks through; the next one is always half in the light above you. **Yellow is only ever light:** in the cracks and the seam while you strain, flooding in as the plate breaks, and a little more of it from above with every rep. Red is the glow from below, what you've done, and it goes out as you break through. Nothing is random and nothing plays by itself: every move answers the body. No fireworks, coins, medals, confetti or sparks. In Party the light is the player's colour. At the end one landing, on stone, in silence, and a light that comes round behind it.

The figures are one person drawn from joints, seen from the side: on the page before a set, and in the squares on the training sheet, which are small windows into the black room.

**The rest between sets of push-ups (v1.22)** is looked at from a floor away: the phone lies flat, and whoever's resting sits or lies beside it. So its numbers are painted the way words are on a road, two and a half times as tall as they are wide and with thicker strokes across, and from low down they stand up and read like any number. They fill the screen, and the last nine a whole screen each. Black and white only, because white is what's seen from the side: **the light comes up from the floor** and the numbers turn black where it has reached, so from across a room how much of the phone is lit is how long is left. The last five seconds the room goes light and dark by turns, then all of it is white: GO. From the corner of an eye, red is counting, light rising is resting, white is go.
Above it, for whoever's close, the sets as blocks you can stand on (red done, gold a best, grey still to come with last time's number), and the person from the counter on top of them: down flat, on their knees, bent over, up, about the place, and back in position on the next block six seconds before it's time. The stack you've just built shrinks into its block; at the end the sets fall on top of each other and the number is all of them.
**The pause bar** is a white bar under the stack that sinks to the floor, and a push-up knocks it back up, past where it belongs. The number goes out with it and comes back with it. It's the only thing at the bottom, and it says how long you can still stop for without a word.

**Party** is that room with a colour per player: whole screens in their colour with their name as big as it goes, others as lines you cross and snap, the standings as full-width bands. Eight fixed colours, told apart by everybody. No places, no podium, no "lost": the end is one name, then something good about each of the others and what they did together. On everyone's own phone each phone lands as a band while they connect, the others' lines climb your screen as they count, and every phone counts in, goes and celebrates at the same moment.

**The test** is that room with a colour for each thing you do. You rest by watching the next one's colour rise. At the end the years come off one at a time, each lying down as a band, until yours is left. It's never compared with your age unless it's younger.

## Onyx (v1.9)

A theme picked in Settings, Look and feel, for OLED screens. The wall is #000000, so its pixels are off. It breaks one rule of dark mode on purpose: the paper doesn't stay paper. The day sheet, the tasks and the workout room are black too, a hair lighter than the wall (#0B0B0C) with thin edges, printed in light ink. Colours keep their meanings. Light blocks are kept for the one thing to press (Next) and what's selected. The marker line is laid on plainly instead of multiplied, which would vanish into black.

**Limited themes (v1.34)** are Onyx in other clothes: the calendar in an edition of its own, for a few days a year, kept by whoever was there. Each has one ground, one thing it's printed with, and one drawing, and the meanings of the colours stay (red done, blue not yet, green met, yellow best). **New Year 2027:** midnight blue, the big number pressed in silver foil, and fireworks as an engraver would do them: fine lines with a dot at the end, seen where the light is. The foil catches the light as the phone tilts, which is what makes it foil and not a gradient. Never gold, never sparkles, nothing that moves by itself.

**Happy New Year** is the calendar doing what calendars do: the last page of the year crossed off, torn away, and the new one under it.

## The head to head

What someone gets in two seconds: what's happened since they last looked, who's ahead and by how much, and where it's heading. All of it is on the first screen at large text: the scores, a line that says what's new, the chart, and the start of where the points come from. Slower, with a finger: any day, any kind of points, any person. Below, for whoever wants more: the week's contest, weeks won, what everybody did, to cheer.

"3 days left"; on Sunday evening it's a clock. Pairing shows one thing at a time, and the number fills the screen. Adding a third person (v1.22) is three phones: the ones that are here stand filled, the others are outlines in blue (not there yet) with what's still to be tapped on them; then the number as wide as the screen, and three names that turn from Checking to Same.

The chart goes to 300, a perfect week, since v1.31: a dotted line with its number in ink, so a line says how far along the week is and not only who's ahead. Points of one workout are a big number, then two thin red bars, effort and growth, with what they're made of as plain rows: what, how much, usually.

What changed about the points is shown by the points themselves (v1.31, once): the real week on the real chart, one large number at a time, what it was in small beside it, and the lines rising as the wave goes through. No page over it, no text to read first.

Motion here answers news. On opening, the page goes back to how you left it and plays forward, one thing at a time: the lines run on, numbers count, places change, the phone thuds, and one line says it ("Dad passed you"). About a second each, never over six, once. Nothing new, nothing moves.

## Fewer boxes (v1.10, Titanium)

The owner found Now full of "square buttons and boxes all similar looking". So: a box only where something is pressed or ticked, or where it's a real sheet of paper. On Now that leaves one sheet (the day), the tick boxes and nothing else: the week is plain numbers with a mark under today, the list sits on the wall under a rule, an update is a line of text, and there's no button along the bottom.

Choosing among a few things (what to train, which page of Settings) is a short list of names in Bodoni at 32 px with a thin rule between them, one short fact on the right, the whole row to press (`.tr-row`). No icons, no arrows, no boxes, no plus sign, and never the word "Log" on a button. The one that's going has a red mark in front.

The training sheet rises from behind the bottom bar, by the thumb, and the mark over Now is a small arrow that says so: up when there's something to open, down when it's open. Nothing else hints at it, apart from one line until it's been used once.

One picture means one thing on a screen: the score for the week is on the binding, and only there. The coach's note is short enough to show whole; it never folds.

## Outside the app (v1.10)

**Notifications have no pictures (v1.32).** The owner, 2026-12-31: "box calendar inside a notification box, and cartoonish stuff just looks immature for an app". No paper, no pad, no marker, no ticks drawn beside the words.

The widget and the download page belong to the calendar's world; a notification belongs to the phone:
- **Widget:** Now in small, one calm surface with the app's own margin on every side and nothing glued to an edge (v1.35). "Day 34" and nothing else in the corner, the score in Bodoni with the leader in ink and the rest fainter, hairlines, the tasks to tick with boxes, done ones dimmed where they stand, Push-ups and today's workout at the bottom. What counts by itself has no box (v1.35.3): a shape of its own that fills up, apart from the tasks, with its number in Bodoni and its name. In the app's theme. Look at it at every size (`bench/phone/widget.sh`).
- **Notifications:** what happened in bold, one line under it, in Android's own layout and the phone's own letters. Opened, the numbers straight on its background, never a box or a colour behind them: scores in Bodoni, the leader first and strongest, the rest fainter; at most one thin line for each person, red is you and so is your name; a list as a list, with a thin square at the end of a line that can be ticked; the evening's reminder as one bar, a piece for each task, red for what's done, and under it the widget's own squares: a rim on what can be ticked, none on what fills by itself. Few words: "Dad passed you", "Dad 143, you 136". Look at them light and dark and at 200% text (`bench/phone/notes.sh`).
- **Download page:** black, one screen, nothing to scroll. The name, a real picture of the app on a phone, one button. The steps come after the tap.

## The note on top (v1.12)

When the app has something to say that needs a tap (an update, notifications that can't get through), it says it as a notification of its own: a block a shade off the wall (`--note`), the app's icon, the thing's name in Bodoni, a short line under it, one solid button. It comes in from above the day sheet and the page makes room, so it covers nothing. One at a time, only on Now. It can be swiped to the side. No links for things that matter: a button.

**The page of an update (v1.30)** is the calmest in the app, on purpose: "something a user barely interacts with", like an iPhone's, not bare bones. The icon (64 px), the version in Bodoni beside it, a 4 px bar in blue (it isn't there yet) with "Downloading" and how far, and what's new between hairlines, the first word heavier: **Added**, **Replaced**, **Moved**, **Fixed**. Nothing is crossed off, torn or lit; the only movement is the bar, and the notes moving up a little once it's in. One key, and only when there's something to press. Where a note leads, the thing itself lights up once, a shade of ink over it for a second (`.here`).

## Held, not tapped (v1.11)

What can't be undone with one tap, or would end something by accident, is held: the button says so ("Hold to finish"), and the red runs across it from the left for 700 ms with the label turning white as it passes. Letting go lets it run back. The same idea as holding a set to remove it (550 ms, a red line under the row). Use it for ending a workout and removing a set, and for nothing that's done often.
