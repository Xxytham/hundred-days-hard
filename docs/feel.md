# How it feels in the hand, and the few sounds

The owner (v1.16): "Cut down on the sounds for now, let's focus on haptics. I currently have to hunt for haptics. Switching screens and opening boxes should definitely. The haptics should also feel expensive, and use the more advanced capabilities of modern haptic engines in flagship phones." And: "i'd want the phone to be quiet while it tracks pushups, I'll be looking at it." The scratch on ticking a box went for good; so did the voice (v1.14).

## Haptics

**The rules:** every tap answers. Small things tick, a page is two beats (it comes, it's there), heavy things thud. What lands on the screen lands in the hand at that moment. **While push-ups are counted there's nothing at all** (`onFloor()`): the phone's on the floor, it would only rattle. Squats and sit-ups are felt rep by rep, because there it's on you. In a workout the phone stays on the floor between sets too (v1.22): a set ends without a buzz, and only "rested" is felt there, because a phone rattling on the floor is heard.

- **`feel(name, o)`** in `app.html` ("how it feels in the hand"). `FEEL` has every name with its score; some are worked out from `o` (`w` a plate's weight, `p` how hard, `k` how close to your best). Calls in the same instant are one: the heaviest plays. So whatever a tap does can add its own on top of the tap's.
- **A score** is steps with spaces between: a letter for what, 1 to 100 for how strong, `@` how many ms after the one before. `c` click, `t` tick, `l` low tick, `d` thud, `s` spin, `r`/`R` quick/slow rise, `f` fall, `h…:ms` a hum, `B` a blast. Two beats under about 45 ms apart are one to a hand; strengths have to be a third apart to be told apart.
- **Taps are felt in one place:** `tapFeel()` runs for every `[data-action]`, so a new button answers by itself. `FELT_DOWN`: keys felt as the finger lands. `FELT_INTO`/`FELT_BACK`: opens something, goes back. `FELT_OWN`: has its own. Switches, choices (`aria-pressed`) and boxes that open in place (`aria-expanded`) are told apart by what they are.
- **Places and pages:** a tab (`placeGo()`, `raceGo()`), a page sliding in or back (`slideIn()`), a day turning (`turnSheet()`), a sheet or the training sheet rising and falling, the counter growing out of its button, Android's Back.
- **The Leaderboard's spotlight (v1.26)** is a sound turned into a haptic (the owner: "No need for the sound, just make the sound into a haptic"): `throw` as the switch goes over, then `chunk`: a click, the weight right under it, the latch, and the room dying away in five low ticks. `flick` when a finger puts it on, `dark` for off. Rolling to another day has nothing of its own (the owner, v1.27: "no sound fx for that though"), only the tap's own tick, and a finger's for each day; then `peg`, a tiny one as each name snaps into its place (the owner: "just a little baby one"), 60 ms apart so a hand can tell them apart, and only in the Android app, where it can be that soft. A new tap is felt even while the last one still rings (`lampGo()`).
- **Celebrations:** `FXFEEL`, the blows of each by the same clock as its picture (`SC` in `FX`). **Move something in a scene and move its blow too.**
- **`Feel.java`** plays a score the best way that phone can: 1) the maker's own effects (`VibrationEffect.Composition`), each asked for first and with a stand-in, since one the phone doesn't have silences the whole score; 2) what lasts (`h`, `B`): Android 16's curves of strength and sharpness; 3) a strength for each millisecond, starting and ending at nothing; 4) on and off. Not `performHapticFeedback`: Samsung leaves some of those out, the light tick among them.
- **Which of these the owner's phone has isn't known yet:** a backup file says it (`motor`, from `feelAbout()`).
- Off, Light (55% as strong) or Full: Settings, Look and feel, `settings.haptics` ("off", "light", unset = full).
- A browser on Android only knows on and off, so strong becomes long. An iPhone has no way to ask for a buzz; Safari's own switch ticks as it's flipped, so a hidden one is (`feelApple()`), never while you're typing. Untested on a real iPhone.

## Sounds

Four, and no more without the owner asking: `rest` (you're rested), `day` (the day's crossed off), `best` (a new best: in the log, at the counter's end, a new age in the test), `win` (a party's winner, a week you won on the Leaderboard, since v1.20 the end of training together, since v1.24 the last day of a round landing). One instrument for all of them: a felt-struck, bronze, slowly fading note in a large quiet room. Nothing scratchy, nothing for a tap.

- `window.SND` is a `<script>` of its own between `MOVE` and the app: `play(name, ms)`, `cut(seconds)`, `render(name, seconds)` for the tests. No files; it works offline. It sleeps once the last note has faded.
- **`SND.warm()` (v1.22):** the room the notes ring in takes a while to work out, and used to stop the marker half way across the day. It's done ahead, 3 ms at a time while nothing else goes on, 3.5 s after opening (`toneWarm()`, only with sounds on), and the sound is put to sleep again.
- In the app: `tone(name, ms)`, `toneCut()`. Never while something's counted, never on silent or vibrate (`AndroidBridge.loud()`; an iPhone's side switch silences it by itself), never with `settings.sounds === false`.

## Checked with

`node bench/tests/feel.mjs`: every place, page, box and key gives something; push-ups give nothing until you pick the phone up; Off is off; the four sounds are warm, not clipped, and come only when they should. A cloud session has no hands or ears: what the owner says about how one feels or sounds beats all of it.
