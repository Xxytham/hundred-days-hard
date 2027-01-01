# Does the counting hold? Made-up people and phones, and what to try with a real one

Run from here: `node sim.mjs squat 400`, `node sim.mjs situp 400` (sets counted out of `app.html`; `MOVE=file` tries another copy), `node light.mjs` (push-ups by light and proximity, with the shaft's own light from `light.json`, which `lit.mjs` measures). `body.mjs` is the made-up person and phone; `squats`, `situps`, `other` (plank, jump), `nothing` (what must not count) and `hard` (styles kept apart from tuning) are what they do. `test-model.js` is the crowd the test's number was checked on. `node pause.mjs 400` (`WHY=1` says which ones went wrong) is push-ups in a workout with the phone left on the floor: three sets, the breaths, the rests and what happens in them.
The real recordings it was tried on are MM-Fit's (a public dataset, 21 workouts, a sensor in the ear); its gyroscope numbers are twice too big and its samples come late and in bunches.

## Thresholds
- Phone error assumed: 0.05 to 0.07 m/s² offset per axis (up to 0.2), 0.02 to 0.08 noise, gravity right, 40 to 250 ms late, or a plain low-pass; 50 to 60 samples a second, up to 5% lost.
- Least depth 15 cm: below that, drift over 5 s and heavy breathing look the same.
- 6° lean for very slow ones: a chest 20 cm lower always leans more; breathing moves it 1 to 2°.
- Walking: 8 changes of direction over 0.9 m/s² in 2.4 s with little speed. The chest bobs 2 to 3 cm at about 2 steps a second.
- 40° between start and end: a new grip is 5 to 15°, a pocket or a table 60° and more.
- Real squats (MM-Fit, at the ear): 1.3 to 2 s each, about 0.5 to 0.6 m, up to 8 m/s² either way. That's why free fall is only under 1.6 m/s² of force, not "a strong pull down".

## To try with a real phone, in this order
1. Ten normal squats, ten slow ones (count to three down, three up), ten to a chair. Missing some: lower `ty` to 0.45, then `m` to 0.13.
2. After the last one: put it down, pocket it, look at it. Something added: `n` 7, or a smaller angle than 40.
3. Ten sit-ups, five crunches; end one set sitting, one lying.
4. Three jumps against a wall mark. Always too high or low by the same: `+ 0.008` in jump() is seconds of flight, 0.01 s is about 1.2 cm at 30 cm.
5. Plank: let the hips sink on purpose. No sag shown: move the phone 5 cm towards the shoulders.

6. Push-ups in a workout, phone left on the floor: ten and stop; ten with a long breath before the last; ten and lie down on it; walk past it in a rest; start early. A set that ends too soon: `8000` in `hfWait()`. One too many from lying down: `HF_LYING`.

## What a real phone could do differently
- Samsung's gravity sensor may lag more than 250 ms while the trunk leans quickly: fast squats would look shallower.
- A case with a magnet or a loose grip adds rattle; averaged away unless it's slower than about 5 Hz.
- An iPhone gives 60 samples a second; jumps are about half a centimetre less exact.
- The rep's own buzz (`buzz.mjs`): 45 ms is fine up to 15 m/s², 400 to 500 ms at every rep isn't (about 93% of squats). A motor near 200 Hz would be worst, because 100 samples a second turn it into a slow push; most are at 150 to 180.
- If samples stop for over a second (the page frozen), squats start afresh and the rep under way is lost.
