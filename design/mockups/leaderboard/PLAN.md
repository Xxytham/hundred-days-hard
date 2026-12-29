# v1.22, the night of 2026-12-28: what gets built and by whom

The owner's words are in NEXT.md, first point of "Waiting" (the go) and "v1.22, a leaderboard for more than two: the plan". Read both, then CLAUDE.md, DESIGN.md, and the docs for your part. The owner is asleep: nobody asks anything, you decide and say what you decided.

Three builders, each in a worktree of its own, all from the same main. The lead (the home chat) merges, tests everything and releases. **Nobody but the lead pushes, bumps VERSION, writes CHANGELOG.md, deploys the server or publishes anything.** Commit on your own branch, in small commits.

| Part | Who | Owns in app.html |
|---|---|---|
| A. Three people sharing | links | `duo`, pairing, sending and getting, `/live` and the bar of Train together, Goals of the others, what goes to the native side, Java, `server/`, Settings' head to head |
| B. The leaderboard's screen | board | the page behind the Leaderboard tab and its pages, the Monday replay and the winner, the score on Now's day sheet |
| C. Hands-free push-ups in a workout | reps | the counter as opened from the workout log, the pause bar, the rest |

## The seam between A and B
```
// The others, in the order they joined, at most two. Each is shaped as `duo` is today:
// { key, s, n, me, name, weight, since, from, mine: { past, sc, cheers }, them: their last box, ... }
function links() { return [duo, duo2].filter((l) => l && l.them); }
```
A writes the real `links()` and `duo2`. B writes `people()` on top of it and everything it draws from that, and until A's part is merged uses a stand-in `links()` right beside it (one line, marked `// A's`), plus a second made-up link from the test seed to draw three:
```
// Everyone in the week: you first, then the others. week(w) = { d: seven days, w: wins, c: contest } or null
people() -> [{ id: "me", name: "You", week, sc }, { id: 0, name, week, sc, L: link }, { id: 1, ... }]
```
`weekBits()`, `lbPoints()`, `byRules()`, `weekData()`, `myWeek()`, `newPts()` and the rules of the points stay as they are and belong to nobody: if you need a change there, tell the lead.
A keeps `duoData()` working for what still uses it; B stops using it for the page.

## A. Three people
- **As drawn and agreed (NEXT.md).** Two or three people, no more. Any day, everyone together on the same Wi-Fi, everyone taps, the same number on every phone, everyone says yes. **Never weaken pairing or the encryption, never add a way in without the promise step and the number.**
- **How (the lead's proposal; do better if you see better, and say so):** three people are three pairs. Each phone holds up to two links, each exactly what a pair is today (`/two`, `/live`, a key only those two have). So the existing pair, its key and its history aren't touched, a phone still on v1.21 keeps working with it, leaving takes only the one who leaves out of it, and the server needs next to nothing. The three phones find each other the way a party does (promises of everyone who's there locked in, then keys shown, then one number for all, then everyone's yes), and the keys of the new pairs are worked out from that room's secrets, each only for its two. The two who are paired already must recognise each other in the room (as Party's `door` does) or nothing happens. A party looking for phones and a week looking for a third must never find each other: a small addition to the server, if one is needed, tables only ever added, `server/test.mjs` for it, and it has to keep working for v1.21. The lead deploys it.
- **On the newcomer's phone** it's just "Pair up": it looks for one phone or for two who are adding someone, whichever is there. A phone that's left over while two others pair is told so, with what to do.
- **Everyone needs v1.22 first:** `Add person` says whose phone has to update when the other one's box is from an older app (`pt`).
- **Joining midweek:** their points since Monday count at once, on all three phones. Everyone counts by the same rules (`from`): the newcomer takes over the pair's.
- **Cheers** are per link, so one for Dad's squat never shows on Kim's.
- **Leaving:** only for the one who leaves. The others go on, everybody keeps their past weeks with each other. (Two people: as today, it's over for both, but **past weeks stay on the phone** and come back if the same two pair again, if that can be done without a new way in; if not, leave it as it is.)
- **A past week keeps who was in it:** three from the week they joined, two before.
- **Level scores: both won** (all of them, if three are level).
- **Train together with three:** the bar on top in three parts, as drawn (`design/mockups/leaderboard/Train.html`), with two as it is today. Both workouts' page and the end for three.
- **Goals:** a third name beside You and the other. **Widget, notifications, lock screen, cheers with the app closed:** three.
- Tests: a new `bench/trio.mjs` (three phones and the real server code, `/tmp/claude-0/s/281947574795/scratchpad/three/three.mjs` is a start): joining midweek, the same three scores on all phones, a cheer to one, leaving, a dishonest server, a phone on the old version, no signal for one, three tapping at once. `pair.mjs` and `mate.mjs` have to stay fine.

## B. The leaderboard's screen
Drawn: `design/mockups/leaderboard/screens.png` and the HTML beside it. **Moving: `design/mockups/leaderboard/motion.html`, open it and play every button; it's what the owner said "Love it" to.** Build that, with the app's real data, tokens and themes (Onyx first, light and dark too).
- **No scrolling to see the leaderboard** (the owner): week, scores, chart and at least the start of the table on the first screen at 412×915 with 130% text, status bar and tabs taken off. Scores and chart also at 360×740 with 150%. Everything else is below for whoever wants more.
- **What happened, as they open it** (the owner: "make sure those beats actually happen and hit and users see them, maybe show important things that happened, like someone passed you, etc, as they open the leaderboard section"). The page goes back to how it was when they last looked, and plays forward to now, one beat at a time, each said in a line above the chart in a few words: "Dad passed you", "You took the lead", "Dad: deadlift 235 × 5, new best", "Kim reached 30 push-ups", "Kim joined", "Dad cheered your squat". On each beat the lines run on to that moment, numbers count, columns trade places, the phone thuds, your line flares. The strongest few, about a second each, never over 6 seconds; a tap goes to the end. Say only what's true: what order things went inside one day isn't known, so a day is one step, and someone "passed" someone if they were behind at the end of the last step and ahead now.
- **They have to be seen:** nothing plays before the page is really on the screen (no sheet over it, not scrolled away, app in front) and the newest box has come or 1.5 s are over; a box that comes later plays only what it brought. What counts as seen is written down beat by beat as it plays, so leaving halfway leaves the rest for next time. Coming back with nothing new: nothing plays, it's as it was left (the tabs' rule). The line above the chart then keeps the last beat, and a tap on it plays it again.
- **Hands on it:** a finger along the chart rolls scores and table to that day, a tick in the hand per day. **Tap a day** (the letter or its column) and it stays: that day's points for each, and under it what each did that day, with Cheer; tap again to let go. **Tap a kind in the table** (Food) and the lines and scores are only that; tap again to let go. Tap a person: their page. Weeks won: tap for every past week and its scores.
- **Red is you**, always, on everyone's own phone: deep when behind, the app's red around level, bright with a glow and a white-hot core from about 15 ahead. Everybody else is a grey. Today in ink.
- **HDR:** on a phone and screen that can, your line goes brighter than white as you lead. Find out what a WebView on Android 14+ can really show (the window's `COLOR_MODE_HDR`, an HDR picture as the light behind a mask, a canvas in a wide colour space, `dynamic-range-limit`), look it up in the docs rather than guessing, build the likeliest one so that it can't do harm (only on that page, only while leading, off when leaving it, everything guarded, the same picture as now where it isn't there), and write down exactly what couldn't be tried without a phone. The Java for it is yours (a small method on the bridge).
- **The end of the week** is a big moment, not a table: Monday to Sunday drawn in about four seconds with the lead changing hands, then the winner. If it's you, your line burns and it should blow them away (light, weight, `feel()`, the `win` sound), then settles into the drawn page. Level: both won.
- The pads, the big bar with plates, the belt and the slips go, with their code, CSS and tests, once nothing uses them. Keep the stamp and the steel block of a cheer (`stampSlam()`; the owner asked for its weight): on giving one, and for the ones that came. Keep the week's contest (as a row of the table), the clock on Sunday evening, "Food counts from Monday", the page about points (short, "How points work"), the way in for someone who isn't paired yet (its picture has to be the new chart, not the bar).
- **Now's day sheet:** the scores on the binding as drawn, leader first, two or three.
- Nothing animates at rest: the canvas draws only while something moves. Reduced motion: it's all just there, the line still says what's new.
- Tests: change what `t.mjs race`, `k.mjs`, `tabs.mjs`, `pair.mjs` and the rest look for, and write `bench/tests/board.mjs` for the beats (each kind; not seen twice; left halfway; a late box; nothing new), the day and kind taps, three people, 360 px at 150%, light and dark.

## C. Hands-free push-ups in a workout
The owner: "make it so if you log pushups during a workoug, you can keep your phone on the ground, and if you dont do a pushup for a certain amount of time it goes to the next set, with a little bar at the bottom you have to bump up, and if it gets to the bottom you're done and it sets a unique looking rest timer you can see from far."
- **The phone stays on the floor for the whole exercise.** Start once from the log. Set, rest, set, rest, until the planned sets are done or they pick it up. Every set is logged into its row as it ends, exactly as if ticked by hand (kept at once: a crash, a call or a dead battery never costs a set).
- **The pause bar:** along the bottom while a set is counted. It's full with every rep's bump and runs down when nothing comes; each push-up knocks it back up, with a kick you can see. At the bottom, the set is over. How long it takes goes by how fast they've been going (a slow last rep of someone fighting for it must never end the set: be generous, about 6 to 10 seconds, measure with the recordings in `bench/tests/moves`), and nobody can lose a set by it: a push-up just after it ran out still belongs to that set if the rest has barely begun. It only starts with the first rep.
- **The rest, seen from two metres away, lying on the floor:** nothing like the timer in the log. Numbers as big as the screen allows, and something only this app has. Suggestion: the person drawn from joints who does the push-ups in the counter gets up, shakes out, walks, and gets back down into position in the last five seconds, while the screen fills with light from the floor; from far away the colour alone says how long. How long the rest is comes from `restFor()` (rest that knows you), or a sensible time for push-ups when it isn't known. When it's up the screen says go, it can't be missed, and the first push-up starts the next set. Going early just starts it.
- One look has to say which set this is, how many reps last time, and what's left ("Set 2 of 3"). After the last set: a clear end, then the log with the next exercise.
- Works by the same sensors as now (nose or chest near the phone, `docs/counter.md`). No buzz and no sound while push-ups are counted (the hand isn't on the phone, and the buzz fools the sensor); the `rest` sound as it's up is fine. The screen stays on. Everything by touch still works: tap to end a set now, add 15 seconds, stop.
- The same for squats and sit-ups counted by movement only if it comes for free. The quick counter outside a workout: the pause bar ends the set there too, if that's better than what it does now; decide and say.
- Look: the black room (DESIGN.md, The counter). Loud where it's meant to be seen from far, exact everywhere else.
- Tests: `bench/tests/hands.mjs` with the pretend sensor: three sets without a touch, a slow last rep, a push-up right after it ran out, picking it up halfway, the app going to the background in a rest, bodyweight and weighted push-ups, an unplanned exercise, 360 px at 150%.

## For all
- Look at real pictures of every state you make, in Onyx at 130% first, and make a contact sheet of the main ones for the lead (`/tmp/claude-0/s/281947574795/scratchpad/v22/<part>.png`), and for anything that moves a strip of frames. It should look expensive and exact, never plain, never childish, never Christmas (no red beside green).
- The words: rules under Design in CLAUDE.md. `node bench/tests/words.mjs` must find nothing new.
- No real names, nobody's health data, in code, tests, pictures or commits: Alex, Sam, Kim, Dad.
- Say nothing about the hidden surprises (EGGS.md), and don't break them.
- Four processors shared by everybody: run only the checks of your part while working (`bash bench/tests/run.sh '^(words|k1) '`, with your own `OUT=`), at most three browsers at once, long ones in the background. No `sleep` loops.
- Update the docs for your part as you go (CLAUDE.md, "Keep these files true"): change what's wrong, delete what's over.
- When done: commit, then report to the lead in under 60 lines: what's built, what you decided, what differs from the plan or the drawings, what couldn't be tested here, what the lead has to know to merge, the checks you ran and what they said.
