# Redesign prototypes: the shared brief

"100 Days Hard" is a gym and habit tracker for a 100-day challenge. One person built it with an AI, uses it every day on a Samsung S25 Ultra (412×915 CSS px), and shares it with friends and their dad. They asked for a FRESH design, not a polish: "Make 3 completely different directions, not 3 versions of one. At least one should use real 3D. Each one shows Today, logging a set, the head to head and crossing off a day, as something I can tap through on my phone. Keep the features people recognize. The calendar look, fonts and layout can all change. Put the things I use most within thumb reach, with fewer buttons. Judge them hard, redo the weak ones." This is what they are most excited about. They know the AI can do amazing things in 3D and said to aim high.

You make ONE direction, as a working prototype. It is a drawing you can tap through, not the app: sample data, nothing saved.

## Must have
1. **Today**: Day 34 of 100, Friday. The hundred (100 days, 27 crossed off, a few partly done, today, the rest ahead), the streak (6 in a row), six tasks, food, the coach's note, the way into the workout and into the head to head.
2. **Logging a set**: mid-workout. Changing weight and reps, marking the set done, last time's numbers, whether you're ahead of last time, the rest time, what's next. This is used with sweaty hands between sets, 25 times a workout. It should take one tap when the numbers are the same as planned, and changing them must be quick, precise and forgiving. Real targets: at least 56 px for anything used mid-set.
3. **Head to head**: you against Dad, this week.
4. **Crossing off a day**: finishing the last task leads to THE moment of the app. It should feel earned, physical and different from anything else, about 1.5 to 3 seconds, and end somewhere you want to stay. The hundred visibly changes because of it.

All four reachable by tapping what a person would naturally tap, within a few taps, starting on Today. Tasks that tick themselves (from a watch) can't be tapped by hand in the real app: in the prototype, once the two hand-ticked tasks are done and a set or two is logged (or if someone taps a self-ticking one), let the evening pass by itself (numbers run up, tasks complete) so the day can be crossed off. After the moment, everything stays explorable, and a small, quiet "Start over" puts it all back.

## The same sample day for all three (use these numbers, so they can be compared)
- Friday, day 34 of 100. 27 days crossed off, 6 in a row. Days 1–33: crossed off except 5, 6, 13, 14, 20, 27 (partly done).
- Tasks: "2 workouts" (ticks itself, 1 of 2), "180 g of protein" (ticks itself, 118 g so far), "10,000 steps" (ticks itself, 7,412), "8 hours of sleep" (ticked itself: 8 h 12 m), "3 L of water" (by hand), "Read 10 pages" (by hand).
- Food: 1,480 kcal so far, aim 2,300–2,500; protein 118 of 180 g. Weight 201.4 lb.
- Coach: "Your best sleep this week, and it shows: you're ahead on every pull so far. Chicken and rice tonight covers the protein."
- Workout: Pull day. Lat pulldown, 3 sets: last time 120×10, 120×9, 120×8 lb. Today set 1 is done at 125×10; set 2 is up (planned 125×9), then set 3. Rest so far 1:12. Next: Seated cable row (110×10, 3 sets), Dumbbell curl (25×10, 3 sets). 4 of 7 exercises to go.
- Head to head, week 2, 2 days 9 hours left. A day is worth up to 10 (share of tasks done), a workout 5, a new best 5, out of 100. You: Mon 10, Tue 10, Wed 8, Thu 10, Fri 3 so far, 2 workouts, 1 new best = 56. Dad: 10, 8, 10, 10, 5, 1 workout, 0 new bests = 48. This week's side contest, longest plank: Dad 1:21, you 1:04. Dad's latest win: "Squat, 145×8", which you can cheer.

## The owner's taste (from months of working together)
- Words: short and direct. Never explain what can already be seen. Sentence case, no exclamation marks, no slogans, no emoji. No " · " separated strings of facts. No big number with a small caption under it ("31 / days crossed off"), they call it an AI cliche; put a number in a row, in an object, or let a picture say it.
- Read `/home/user/hundred-days-hard/.claude/skills/ui-unslop/SKILL.md` and `/home/user/hundred-days-hard/.claude/skills/unslop/SKILL.md` first and obey them: no rounded cards, pills, glass, glows, neon-on-black, purple gradients, stock icon sets, activity rings, confetti. Every choice comes from the direction's own idea.
- Their dad uses it too: it has to be obvious to someone who has never seen it, and readable at large text. Nothing below 14 px. Contrast at least 4.5:1 for text.
- One main thing per screen. Fewer buttons, more use. What you use most sits in the bottom 45% of the screen, where a thumb reaches. Big things to look at go on top, things to touch go at the bottom.
- Motion answers a touch, is quick, and stops. Small haptics with navigator.vibrate where it helps (wrapped in try). Honour prefers-reduced-motion.

## Technical
- A folder with `index.html` (complete document, <!DOCTYPE html>, plain readable script, not minified) plus its own files if needed (e.g. three.module.min.js, textures). Relative paths only. It will be published as a claude.ai artifact: a sandboxed frame, no network except Google Fonts (link stylesheet) and cdnjs/jsdelivr scripts, no device motion, no alert/confirm, localStorage optional. Prefer shipping libraries as own files (get them from registry.npmjs.org with curl; keep the licence comment). No AVIF.
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, env(safe-area-inset-*) padding, height by 100dvh. `<title>` and right after it a `<meta name="claude:search" content="…">` (2–4 plain sentences on what the page is; no names of people). No page scroll-bounce or text selection on controls, no 300 ms delays, touch-action set right.
- Must work at 412×915, 390×844 and 360×740, and with the browser's text 130% larger. On a wide screen, show it centred at phone size on a fitting ground.
- Smooth on a phone: 60 frames a second in the main interactions, idle = no work (stop the render loop when nothing moves). Check with 4× CPU throttling. If WebGL isn't there, fall back to something sensible instead of a blank.
- Test with Playwright: `require('playwright')` works from anywhere, chromium.launch() needs no options (for WebGL add args ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']). No page errors. Take screenshots of every state and the key frames of the big moment, LOOK at them, and be your own hardest critic: what would a top studio's design director say? Redo what's weak. Do at least three full passes. Don't stop at "works".
- Other agents share this 4-core machine: keep commands under a minute, don't leave browsers running. Work only in your own folder. No personal data. Don't commit, publish or touch the app's repo.

## Hand back
The folder path, one paragraph on the idea and why each of the four moments works, how to reach each state in taps, what's weakest about it (honestly), and file sizes. Leave final screenshots at 412×915 in `<folder>/shots/` (today, set, duel, cross-1..4, after), taken at deviceScaleFactor 2.
