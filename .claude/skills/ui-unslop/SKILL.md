---
name: ui-unslop
description: Visual guardrail against AI-generated and template-looking interfaces, the visual counterpart of the unslop writing skill. Use whenever you design, mock up, restyle or review any screen, component, icon, chart or animation in 100 Days Hard. Run it while designing, then again as a review pass on screenshots before showing the owner anything.
---

# UI unslop

The unslop skill keeps the app's words from reading as machine-written. This skill does the same for how the app looks. Most fitness apps, and most interfaces an AI produces when nobody steers it, are built from the same kit: rounded cards on a dark background, a neon accent, pill buttons, an icon in a tinted square beside every heading, a row of stat tiles with a green "+12%" chip. People recognize that kit at a glance and stop looking. The goal is that someone who sees a screenshot of 100 Days Hard can't mistake it for any other app.

## Core rule

Every visual choice needs a reason that comes from **this app's own idea** (the tear-off day calendar in `DESIGN.md`). The question is what the chosen reference object would do, not what apps usually do. If the only reason for a choice is "that's how apps look", change it.

Equally: don't swap one cliché for its opposite cliché (brutalist black borders on everything, random rotation, "quirky" hand-drawn squiggles). Being different only works if it means something.

## The kit to avoid

This is about everyday screens. The big moments (celebrations, Party, the counter's black room) use light, weight and motion as hard as they like, as long as they come from the app's own things.

Check every screen against these. Each hit needs a reason tied to the design idea, or it goes.

### Surfaces and layout
- **Everything in a card.** Rounded rectangles with soft shadows around every section, cards inside cards, a card grid as the page. Use space, alignment, rules (thin lines), type size and position to group things. Use a container only when the object really is a separate thing (a sheet, the number pad).
- **One radius everywhere** (12–24 px on every box, button and chip). Corner shapes should come from the reference object.
- **Glassmorphism**: backdrop blur, translucent panels, frosted bottom bars.
- **Floating-island navigation**: a pill-shaped tab bar hovering above the bottom edge with a glow, or a raised centre button.
- **Even, symmetric weight**: every section the same size, everything centred, nothing allowed to dominate. Each screen should have one thing that is clearly the biggest.
- **The dashboard reflex**: turning every number into a tile in a grid of 2–3. A number can sit in a sentence, a table row, a margin or a column of figures.

### Colour and light
- **Purple, indigo or blue-to-pink gradients**, gradient text, "aurora" blobs, mesh backgrounds.
- **Glow**: coloured outer shadows, glowing borders, neon rings. Light in a big moment (a celebration, Party) is something else: it's part of the scene.
- **Gym-app dark mode**: near-black background with a single neon lime, electric orange or cyan accent.
- **Default framework palettes**: Tailwind's emerald-500, rose-500, zinc and slate greys, shadcn defaults. Pick colours from the reference.
- **Colour as decoration.** Colour should mean something, the way the bumper-plate colours mean plate weights. A colour that means nothing is noise.
- **Green and red chips with arrows** for every change. Show a change some other way where you can (position, a line, a word, a mark that belongs to the design).

### Type
- **Inter, SF or Roboto as the only typeface**, or any font picked because it's the safe default.
- **Bold italic condensed uppercase "athletic" headlines** (the "BEAST MODE" look).
- **Tiny all-caps letter-spaced eyebrow labels** above every heading.
- **Muted grey 13 px text everywhere** as the default for anything secondary. Hierarchy should come from size, weight and position, with grey used rarely.
- **Big number, small grey label under it**, repeated across a row. If a number deserves size, give it room and context instead.

### Icons, imagery and decoration
- **Stock outline icon sets** (Lucide, Heroicons, Material Symbols) dropped beside every label, especially inside a tinted circle or rounded square.
- **Emoji as UI**: 🔥 streaks, 💪, 🏆, ✨, 👋 in greetings.
- **Sparkles for anything AI**, shimmer effects, an orb or gradient blob as the coach's avatar.
- **Gym imagery**: flame streak icons, trophies, medals, confetti, muscle diagrams, generic dumbbell glyphs, motivational quote cards.
- **Activity-ring lookalikes**: concentric progress rings, and circular gauges for everything.
- **Illustrated empty states** with a floating character and "Nothing here yet!".
- Draw the app's own marks instead, in the language of the reference (the plate icon and the TNT sticks are examples of marks that belong to this app).

### Components
- **Pills for everything**: pill buttons, pill chips, pill segmented controls, "New" badges.
- **Toggle switches styled like iOS**, unless the reference has its own kind of switch.
- **Skeleton shimmer loaders.** The barbell loader is the kind of thing to keep: a loader that's about the app.
- **Toasts with a coloured icon** sliding in from a corner.
- **Hero greeting header** ("Good morning, Sam 👋", "Let's crush it today!") at the top of the main screen.
- **Bottom sheet with a grab handle** for every secondary action.

### Charts
- **Smooth spline lines with a gradient fill underneath**, donut charts, a radial chart for one number.
- **Default chart-library look**: grid on all sides, legend boxes, tooltip cards.
- Prefer plain lines, real units, labelled ends, and a mark for what matters (the goal line, the best day). Load the `dataviz` skill for any chart.

### Motion
- **Something moving on every tap**: springy scale-downs, bounces, staggered fade-up on every list, page transitions that slide everything.
- **Idle motion**: pulsing dots, breathing glows, looping gradients.
- Follow the Motion rules in `CLAUDE.md`: everyday motion answers a tap or news, short and small, transform and opacity only. The big moments have their own rule there: they get everything.

### Words on screen
- " · " separated lists of counts ("5 lifts up · 3 new bests · 1 down"), exclamation marks, "Oops!", "You're all set!", "Let's get started", "Unlock", "Level up", "Crush it", "Journey".
- Labels that describe the UI ("Your stats overview") instead of naming the thing ("Sleep").
- Explainer text under every element. If something needs a paragraph to be understood, change the design.

## Where to look instead

The app's own idea is chosen: a tear-off day calendar on a wall, with real things on it (paper, a loaded bar, a belt, a stamp), and a black room where the phone counts. Its rules are in `DESIGN.md`. When something isn't covered there, ask what that object would do, done with care and money, then add the answer. Plain isn't the goal: avoiding the kit should make the app look more expensive, never emptier or simpler.

## Review pass (run on screenshots before showing the owner)

Take 412×915 screenshots of every screen you touched, in Onyx at 130% text first (the owner's phone), then light and dark, then 360 px at 150%, and check:

1. **Logo test.** Cover the app's name. Could this be any other fitness app or a generic template? If yes, it isn't done.
2. **Kit count.** Count cards, pills, stock icons, gradients, glows and grey eyebrow labels on the screen. Each one needs a reason from `DESIGN.md`.
3. **One hero.** Name the one thing a person sees first. If you can't, or three things tie, fix the hierarchy.
4. **Colour meaning.** For each colour on screen, say what it means. Drop the ones that mean nothing.
5. **Squint test.** Blur your eyes (or downscale the screenshot to 25%). The structure should still read, without boxes doing all the work.
6. **Thumb test.** The things used mid-workout are in reach of the thumb on a 6.9" phone, and tap targets are at least 44 px.
7. **Words.** The Words rules in `CLAUDE.md`, and `bench/tests/words.mjs`.
8. **Worth it test.** Does it look expensive? If it's become plain, empty or childish while losing the kit, it isn't done either.
9. **Reference test.** For three random elements, say which rule in `DESIGN.md` produced them.

Fix what you find.
