# Sounds

The owner (v1.14): "Get rid of the voice, lets incorporate sounds somewhere though." The voice that counted out loud is gone for good; don't bring speech back.

**The rule: a sound where something lands, breaks or is struck.** Never for a plain button, a tab, a toast or a page. It goes with the buzz that's already there, at the same moment.

- **`window.SND`** is a `<script>` of its own in `app.html`, between `MOVE` and the app (no template literals). No files: every sound is built from oscillators and noise when it's needed (`osc()`, `air()`, `ring()`, `thump()`, `blast()`), so it works offline and no two are quite the same. What a thing is made of is in which overtones it rings at (`DISC`, `BAR`, `BELL`, `WOOD`, `MAR`).
  - `S`: the single sounds. `SND.play(name, { v: how loud, at: in how many ms, … })`.
  - `C`: one for each celebration, by the same clock as its picture (`SC` in `FX`). **Change when something lands in a scene and its sound has to move too.** `SND.scene(name, two)`; `SND.cut(seconds)` fades it out.
  - Everything goes through one limiter and one room (`kit()`); `WET` says how much of the room a sound gets.
  - `SND.hold(true)` keeps the phone's sound awake while the counter, a party or the test is open; otherwise it goes to sleep 1.4 s after the last sound. One that's woken too late (an iPhone waits for a tap) isn't made at all, rather than late.
  - `SND.light(true)` while movement is being counted: nothing under 320 Hz, so the speaker can't shake what the phone feels.
  - `SND.render(name, o, seconds)` makes one into a buffer, for the tests (`"fx:plate"` is the celebration, `"plate"` the plate).
- **In the app: `snd(name, o)`**, `sndScene()` (the celebration that has just begun), `sndCut()`, `sndHold()`. Off when `settings.sounds === false` (Settings → Look and sound → Sounds; on for everybody else). The counter, a party and the test play at the phone's media volume even on vibrate, because you're not looking at the screen; everything else only when the phone isn't on silent or vibrate (`AndroidBridge.loud()`). On an iPhone the switch on the side silences all of them (`navigator.audioSession = "ambient"`, which also leaves your music playing).
- **Where:**
  - Counter: wood for 5, 4, 3, 2, 1 and a higher one for go; a wooden bar for each rep, higher the closer you are to your best (`repSnd()`; without a best it climbs from ten to ten), every tenth rings on, level with your best is struck twice, and past it bells go on climbing with the celebration's own sound under them. A plank: every 10 seconds, and a low double knock when the hips drop.
  - Party: a line you pass snaps, the bands climb at the end, the winner's colour lands, the finale.
  - The test: two knocks at 10 seconds, 3, 2, 1, a bell at the end, the bell twice when the rest is over, and the years falling.
  - Workout log: plates clank onto the bar (the heavier the lower), the bar goes back on its hooks when a set is logged, a new best slams, the bell when you're rested.
  - Leaderboard: plates, the stamp, the belt.
  - Now: the marker, on a task ticked by hand and through a finished day; paper as it tears.
  - All that fuel.
- **Nobody has heard them but the owner:** a cloud session has no ears. They were checked by drawing their spectrum and by level (`node bench/tests/snd.mjs`: nothing broken, nothing over full scale, nothing too quiet, each at its moment). What the owner says about how one sounds beats all of it.
