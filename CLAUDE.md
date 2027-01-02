# 100 Days Hard — notes for Claude

A gym tracker for a 100-day challenge, built for the owner and shared with friends. One HTML file (`app.html`) is the whole app. It ships three ways:

1. **Installed Android app (main one the owner uses).** `android/` wraps `app.html` in a WebView APK, locked to portrait (`screenOrientation`; the web manifest says portrait too). Data lives on the phone. Samsung Health numbers arrive through Health Connect.
2. **Claude artifact (web).** https://claude.ai/artifact/XAhfUhWMsa4JCgrTkEJTEE, published from `app.html`. Data lives in the artifact's database under the owner's private `data/users/<id>/` path.
3. **iPhone home-screen web app** for friends, at https://xxytham.github.io/hundred-days-hard/ (GitHub Pages, built by `web/build.sh`). Data lives in that phone's browser storage. The friends' download page is `/get/`.

**Design:** `DESIGN.md` ("Cross it off": a tear-off day calendar on the wall). Before changing how something looks, read it and load the `ui-unslop` skill. For the app's words, the rules under Design below are all you need; `unslop` is for longer writing. `ROUND2.md` has the bigger plan for v2.0, for when the owner brings it up.

## How the owner works with you

The owner is not a programmer and reads on a phone.

- **The one rule, for replies and for every word in the app: simple and, more importantly, direct. Don't explain what they can already see.** The answer first, in plain words. Real numbers, even when they're not flattering.
- **That's about the words. The app itself is never the easy version.** It should feel expensive and sophisticated, do a lot, and now and then blow you away. No oversized childish buttons, no beginner mode, no feature left out or watered down to keep things easy. Clean means less clutter on a screen, not less in it.
- **Wait means wait.** When they plan, take notes, say "don't build yet", "I'll approve it" or that more messages are coming, nothing about the app gets built, pushed or released until they clearly say go ("go", "go ahead", "build it"). Answers, comments and new ideas in between aren't a go, and neither is silence. Read, search and draw meanwhile, and keep every wish in their own words (`NEXT.md`, Waiting). When they've said it all, show the plan, with whatever you really need to know; nothing, if nothing's open. A go covers the plan as it stands then: build it all, test it and release it as one update.
- **What you decided yourself, and what came out different from the drawings, they want to hear before it's finished**, not after (v1.20: they stopped the build to ask). One short message, with a picture of the real screens.
- **A question gets an answer**, not a change. **A plain request to change something is its own go:** it joins the update being made, or ships by itself when there's none.
- **A whole new look or screen is drawn before it's built** (an artboard, or pages to tap through), so they say go to something they've seen. Adding to a screen that's there isn't that.
- **One update, not a pile of small ones.** Few things finished beat many half done. Something obvious you notice on the way goes in. A matter of taste goes in the plan; after the go you decide, and say what you chose.
- **Challenge a plan you'd do better**, briefly, and say what you'd do.
- **Risky, or can't be undone: leave it for them.** Deleting data, keys, the server, making something public that wasn't. Releasing what they said go to isn't one of these.
- **They like to watch it being made** (v1.21: "anything I can see while you do this… I like the orange segment bar"). That bar is the task list: make it many small steps with plain names and keep it true, and send a picture or a clip when there's something new to see.
- **When they're asleep or away, never ask.** Ask before they go, carry on after a usage reset by yourself (`send_later`), push unfinished work to the branch `backup/night`, release what they said go to and nothing else, and settle matters of taste yourself. Once it's out, the rest of the night goes into checking, speed, words and the next plan (v1.22: "use all the usage doing productive things"). They wake up to one short message.
- **When something's out, say what's new**, and only if there is any: what's worth trying, what you couldn't test on a real phone, what they have to decide.
- **Never blame or claim what you can't prove.** Auto Blocker was once blamed while it was off. When something has to be done outside the app, the app says exactly where, and opens it.
- **A correction counts everywhere.** Fix it, look for the same thing on every screen, and make it a test (`bench/tests/words.mjs` for wording), so they never have to say it twice.

## Working without waste

From an audit of the chat that made v1.9 to v1.19 (2026-12-28).

- **One chat per update** (`NEXT.md`). That chat reread 467,000 tokens at every step by the end; a new one starts at about 60,000.
- **Test what changed, then everything once.** While going back and forth with the owner, run only the checks for that part (`bash bench/tests/run.sh '^(k1|words) '`), show them a picture, and change it again if they want. The full run comes once they're happy, right before the release, and never gets skipped. Of all the working time, 56% was tests and builds.
- **One chat builds, the home chat plans.** While an update is being built, the owner plans the next one in the home chat, which reads, searches, draws and writes `NEXT.md`, and doesn't touch the app. Never two chats changing the app at once: it's one file with one version number, and everybody gets what's released.
- **Never wait inside a command.** Long tests, builds and releases run in the background while you do something else, and nothing is polled with `sleep`: a third of all tool time went there. Don't leave a helper idle for five minutes either: its next step pays for everything it knows again.
- **Helpers:** lookups go to a small model. A big release gets a fresh pair of eyes before it ships: give it the code and what it's meant to do, not your opinion (one found 9 real problems in 15 minutes). Build it yourself unless the parts are truly separate: the app is one file, and merging costs more than it saves. Stop helpers nobody is waiting for.
- **Faster:** measure, take the worst thing first, keep only what's measurably better, and give the real numbers (`ROUND2.md`, `bench/`).

## Ground rules

- **No personal data in code.** Friends install the same app, so defaults stay generic (no goals, generic tasks, start date = today). The owner's own goals and settings live in their saved data, not in `defaultGoals()`/`defaultSettings()`.
- **Never lose the owner's data.** Every change to the stored format needs a migration in `normalizeDay()` (or the matching loader), and old backups must still restore.
- **One odd day never costs the others:** a day that can't be read is kept as it is, and a whole copy that can't be read is put aside (`hundred-days-hard.v1.unread`) before anything is written over it (v1.9-beta.8). Code that runs while saved days are being read in (`normalizeDay()` and what it calls) can't use anything defined further down the script.
- **Never make a new signing key.** The APK is signed with the key in the `KEYSTORE_B64` Actions secret. A different key means the phone refuses the update unless the app is uninstalled, which wipes its data. `android/build.sh` refuses to sign without the real key; use `TEST=1` for local test builds.
- **Bump `android/VERSION` (`code` +1, `name`) for every release** and add its section to `CHANGELOG.md`. **Only a big update has a name; every other one is just its number in three parts, `## v1.30.1`** (the owner, 2026-12-30: "From now on, updates get no name unless it's a big update, just vx.x.x"). A big one is `## v1.31 · <Name>: short description`: one to five plain words about what's in it, under about 28 letters, the first with a capital, then a colon and a space, or the app reads it all as a description (`relParts()`, `UpdateJob.words()`).
- **Updating is something you barely notice** (the owner, 2026-12-30: "It needs to be something a user barely interacts with, look at apple's IOS updates", "This doesn't mean bare bones"): it goes in by itself, and by hand it's one tap. No show, no crossing off. **One that has to be installed waits for their tap** (2027-01-01: the scan came up over the home screen), so keep those few: put changes to `android/` together.
- **Release notes are simple: "Replaced X with Y", "Moved X", "Added X", "Fixed X"**, one thing a line, by the name it has in the app. What's new or has moved gets its explanation behind it, `<!-- what it means | place -->` (`docs/updates.md`). They show while the update goes in, like updating a phone, and again afterwards, where whatever is new or has moved is explained too (the owner, the same day). Pushing a VERSION change to `main` makes GitHub Actions build and publish the signed APK as a Release. **There's one version for everybody at once, so test fully first.**
- After changing `app.html`, also republish the artifact (see below) so both versions stay the same.
- **There are surprises hidden in the app** (`EGGS.md`). Never tell the owner where, and never hint at it in the app or the changelog.

## Where things are written down

Read the file for what you're about to change; you don't need the others. Each says what's newest at the top.

| File | What's in it |
|---|---|
| `docs/now.md` | Now: the day sheet, the week, the list, tasks and targets, crossing off, the number pad |
| `docs/counter.md` | The counters (push-ups, squats, sit-ups, …), the celebrations past your best, Party, the training sheet |
| `docs/feel.md` | Haptics (every tap answers; `Feel.java`) and the four sounds. **Before adding a button, a page or anything that lands** |
| `docs/test.md` | The fitness test: stations, the rest, how the number is worked out and from which published tables |
| `docs/workouts.md` | The plan, the workout log, the loaded bar, rest, the lock screen, the breakdown, splits |
| `docs/head-to-head.md` | The Leaderboard, what's new on it, the end of a week, cheers, pairing, encryption, the server (rules: `LEADERBOARD.md`) |
| `docs/history.md` | Goals and where they're heading, History's pages, the charts you can touch, strength, compare, all that fuel |
| `docs/coach.md` | The coach (Gemini Nano on the phone): what it's told, when it writes, what's checked |
| `docs/health.md` | Samsung Health through Health Connect, calories burned, the watch source |
| `docs/rowing.md` | Rowing |
| `docs/setup.md` | First-time setup, rounds, units, appearance and what makes it feel like an app |
| `docs/data.md` | Saving, backups, the shape of the data, large text and small screens. **Before touching anything stored** |
| `docs/android.md` | The native side file by file, widget, notifications, shortcuts, icon |
| `docs/updates.md` | How a new version reaches the phones and installs itself, what can stop it, sharing. **Before touching `Update*.java` or `Stop.java`** |
| `DESIGN.md` | The look. **Before changing anything the owner sees** |
| `EGGS.md` | The surprises |
| `NEXT.md` | What's waiting for the next update, and how a chat for it is started |
| `ROUND2.md`, `REDESIGN.md` | The two big rounds: what was done, the numbers, and what's left for v2.0. Their rules on what must not change still hold |

## Keep these files true

The next chat knows only what's written here, so this is part of every update, not something for later.

- **How something works changed:** its file in `docs/`. **How it looks:** `DESIGN.md`. **What's waiting:** `NEXT.md`, its prompt too. **How to work with the owner:** this file, the same day they say it.
- Change the line that was wrong instead of adding another one, and delete what's over. This file is read by every chat and every helper, so it stays short.
- Say what should come out of it, not a ritual. "Always ask a question" or "always list four things" makes a chat do it when there's no reason to.

## File map

| Path | What it is |
|---|---|
| `app.html` | The whole app: CSS tokens at the top, the markup, then scripts: TweetNaCl, `FX` (celebrations), `MOVE` (counting by movement), `SND` (sounds), `PAPER` (paper), and the app itself last. Written as an artifact page (no `<html>`/`<head>`; the artifact host and `build.sh` add them). The app's script has no template literals, and what runs while saved days are being read can only use function declarations. |
| `android/build.sh` | Wraps the page, then builds the APK with Gradle (`android/build.gradle`, Android Gradle Plugin, `./gradlew`). `TEST=1` signs with the debug key. Downloads the SDK via `setup-sdk.sh` if missing (needs `dl.google.com`); Gradle needs `services.gradle.org`, `dl.google.com` and Maven Central (Maven Central sometimes answers 429; just run again). Gradle was added for the Gemini Nano library (`com.google.mlkit:genai-prompt`), which brings Play services and Kotlin libraries. Since v1.9-beta.9 the build leaves out library code and resources nothing uses (R8, `android/proguard.pro`; 10.8 MB → 3 MB). Nothing is renamed or rewritten, and the app's own classes and ML Kit are kept whole; a new library that looks things up by name needs its own `-keep` line. |
| `android/res/` | App icon (`drawable/ic_app.xml` on `drawable/ic_app_bg.xml`, since v1.35 the limited one for 2027, `docs/android.md` has the way back; `ic_app_mono.xml` for themed icons; `ic_stat.xml` for notifications), launch screen (`ic_splash.xml`, a small day sheet, with a `drawable-night/` copy; theme in `values-v31/themes.xml`), the font for the widget and the notifications (`font/bodoni.ttf`, Bodoni Moda 900, letters and digits). All of these are generated by `tools/make_icon.py` from the bundled Bodoni Moda; edit the script, not the files. Also the widget layout, colours (`values/`, `values-night/`) and the shortcut icons (`sc_push/pull/legs.xml`, used by position; the shortcuts themselves are dynamic since v1.4, see Home-screen shortcuts). |
| `android/src/.../*.java` | The native side: `docs/android.md`. |
| `android/assets/fonts*` | Bundled Bodoni Moda and Schibsted Grotesk (variable, latin) so the APK works offline. `assets/index.html` is generated, not committed. |
| `bench/` | Measures the app and checks it: `bench.mjs` (speed, against any older version), `flame.mjs` (flame graphs), `pair.mjs` (the head to head on two phones), `trio.mjs` (on three, with a server that lies), `party.mjs` (a party on several), `same.mjs` (two versions draw, save and send exactly the same), `saved.mjs` and `keep.mjs` (try to lose data). `seed.mjs` makes up the data, `lib.mjs` stands in for the phone. `tests/run.sh` runs every check (about 8 minutes, in the background); `tests/board.mjs` is the leaderboard's screen; `tests/points.mjs` its points; `tests/mate.mjs` is training together, on two phones; `tests/goals.mjs` is goals, theirs too; `tests/fore.mjs` the sums behind a goal's date. `tests/polish.mjs` is what mustn't jump, blink or give a moment away, frame by frame. `tests/end.mjs` is the end of a round. `tests/restore.mjs` is restoring and undoing it, `tests/finds.mjs` what whole days in the app turned up. `tests/gym.mjs` is swaps, ready-made workouts, supersets and cardio by hand, `tests/auto.mjs` what ticks itself and the task list. `tests/odd.mjs` is odd days with everything pressed at random. `tests/hands.mjs` is push-ups with the phone on the floor, `count/` made-up people over a sensor. `phone/` is an Android 15 simulator and what runs on it, the app updating itself first of all (`update.sh`), training together with the app closed (`mate.sh`), pictures of every notification (`notes.sh`) and the copies of the backup (`keep.sh`) (about 10 minutes to set up and start, 10 more for its tests; not beside the other checks, or its system falls over). Not part of the app's build. See `ROUND2.md`. |
| `tools/artifact.py`, `tools/check_release.sh` | The page for the artifact; and, after a push, whether the release is there, signed with the right key, and the web app new. |
| `tools/native.py` | Which version last changed the Android side (`native`, `sum` in `android/VERSION`). One that didn't is taken in by the phones without an install. **After changing anything in `android/` but `VERSION`: `tools/native.py new`**, or it won't build. |
| `tools/road.py` | The long numbers of the rest between sets of push-ups (`ROAD`), from the app's own font. |
| `tools/wrap_page.py` | Wraps `app.html` into a full document with bundled fonts, without comment lines and indentation. Used by both builds. Puts this version's section of `CHANGELOG.md` in as `NEWS` (what's new, shown after an update) and, for the app, in `news.json`. For the Android app the script goes into `app.js` beside the page (compiled on another thread while the page is laid out); `--pwa` keeps it in the page and adds the home-screen tags, the build number and the service worker. `app.html` has to keep its shape (theme script, `<style>`, markup, one big `<script>` last), and the script no template literals, or it isn't slimmed. |
| `web/` | iPhone web app pieces: `manifest.webmanifest`, `sw.js` (offline cache), `icons/` (rendered from `tools/make_icon.py`'s preview SVG), `get/index.html` (the download page, v1.10: what someone sees after scanning the code. Black, one screen, nothing to scroll: the name, a real picture of the app, one button for the phone they're on; the steps come once it's tapped, over the same screen, and Back closes them. A computer gets the code to scan. On a Samsung the first step is turning off Auto Blocker, `#blocker`, since it stops the install and a page can't open it. Added to an iPhone's home screen from there, it opens the app itself), `get/app.webp` (that picture, made by `node bench/shot.mjs` with made-up data; make it again when Now changes a lot), `build.sh` (outputs `dist/web`, fills in the version and the code). **A push that touches `web/` starts a build**, so keep it with a release. |
| `server/` | The head to head's server (see Head to head): `board.js`, `schema.sql`, `test.mjs`, `local.mjs` (the server on this computer), `deploy.sh`, `live.mjs` (the real one, after a deploy). Not part of the app's build. |
| `.github/workflows/build-apk.yml` | On a change to VERSION, the workflow or `web/`: `build` job signs the APK and makes a Release (assets `100-days-hard-v<name>.apk` and a fixed-name `100-days-hard.apk`, so `releases/latest/download/100-days-hard.apk` is always newest), and the `web` job deploys `dist/web` to GitHub Pages. |

## What goes wrong if you don't know it

- State changes call `save(id)`, or they're only kept once the app is left (`docs/data.md`).
- Three places: Now (`view === "today"`), Leaderboard (`"race"`), History (`"history"`). **A tab brings its place back as you left it** (`placeGo()`, `places`): same scroll, same page, nothing slides or plays again (the owner, v1.13). A page opened from a number on Now is a look aside, and History stays on its first page. Pages rebuild with `render()`; anything that plays has to know what was already seen.
- What covers the whole page (`rep`, `gm`, `ld`, a party, the test) is in `under()` and `elsewhere()`, so nothing opens under it (`docs/now.md`).
- Nothing on a page jumps: what has to make room goes through `glide()`, `coachTurn()`, `stTurn()` or `beside()`, and a tap counts for what was under the finger as it came down (`docs/now.md`).
- Work with `dayTypes()`, `ALL_TYPES`, `typeName()`, never the words push, pull and legs (`docs/workouts.md`, Splits).
- A day can have more than one workout (v1.20): `partsOn(day)` and `liftsOn(date)`, never `day.workout` alone, to learn what was lifted (`docs/data.md`).
- The top of a page is `--st`, not `--sat`: the bar of training together may be over it (`docs/head-to-head.md`).
- A goal has steps ticked by hand or a number (`g.aim`); read one with a number through `goalView(g)`, and never send a body weight to the other phone, only what's left to go (`docs/history.md`, `docs/head-to-head.md`).
- A day's weight is read with `weightOf(day)` and written with `setWeight()`.
- Dates from an earlier round go through `dayRef()`.
- Every tap answers in the hand (`tapFeel()` sees to that); what lands on the screen calls `feel()` as it lands. While push-ups are counted the phone neither buzzes nor makes a sound (`docs/feel.md`).
- Nothing may be underlined to say it can be pressed: a printed key, a whole row, or an arrow in place.
- Notifications are plain: Android's own layouts, no pictures or paper; text only in `@color/note_ink`, `note_dim`, `note_red`, `note_near`, `note_far` (`docs/android.md`).
- A `//` in the middle of a line swallows the code after it (it hid a bug for a month): `/* */` there. `bench/tests/swallow.mjs` checks.
- The owner's phone: Onyx, 130% text, 412 px wide. Check 360 px at 150% too.

## Seeing the owner's progress

- **Web version:** `db_list` (the `claude-artifacts` tools) on collection `data/users/me` of the artifact above. Documents are `settings`, `goals` and one per date.
- **APK:** ask the owner to send a backup (Settings → "Send a copy to Drive or email") and attach the JSON to the chat.

Treat that data as the owner's private health info. Read it to help them, and never paste it into the repo or the published page.

## Shipping a change

1. Edit `app.html` (and `android/` if native code changes).
2. Regenerate test pages with `python3 tools/wrap_page.py android/assets/index.html` and `web/build.sh` (serve `dist/web` with `python3 -m http.server`). Test in Chromium with Playwright at 412×915, in Onyx at 130% text first (that's the owner's phone, a Samsung S25 Ultra). To exercise APK-only paths, inject a fake `window.AndroidBridge` with an init script (see the methods in `MainActivity.Bridge`). Check for page errors, and take screenshots for anything visual (screenshots and one-off scripts stay in the session's scratchpad; a check worth running again goes in `bench/tests/`). Before a release, all of it: `bash bench/tests/run.sh`, `node server/test.mjs` if the server changed, and `bench/phone/update.sh` if anything about updates did.
3. Optionally `TEST=1 android/build.sh` to check it compiles (the first Gradle run downloads a lot; later runs are quick). Don't hand that APK to the owner; it won't install over theirs.
4. Bump `android/VERSION`, add the changelog section, commit, push to `main`. That triggers the "Build APK" workflow, which publishes the signed APK to the repo's Releases page. Phones take it in by themselves, without an install when only the page changed (`docs/updates.md`).
   - Claude sessions can push `main`, but can't push or delete tags, create releases, or set secrets (the session's GitHub proxy blocks those). Why a job failed can be read: `gh api repos/xxytham/hundred-days-hard/commits/<sha>/check-runs`, then `check-runs/<id>/annotations`. Only the failed job can be run again, once the owner says yes (`gh api -X POST repos/xxytham/hundred-days-hard/actions/runs/<run>/rerun-failed-jobs`); what's signed and released stays. For `web`, a day later: until its first upload has expired there are two, and GitHub refuses (v1.33.1). Reading releases does work, so run `tools/check_release.sh` in the background after the push: it waits for the build, and checks that the APK's signer SHA-256 is `9851d428…fb26b`, its version, that it opens, and that the web app is new. If a build is missing, ask the owner to check the **Actions** tab, or the **Releases** page at https://github.com/Xxytham/hundred-days-hard/releases, and to use **Run workflow** on "Build APK" if a build needs re-running.
5. Update the artifact: `python3 tools/artifact.py` makes `dist/artifact/index.html` (`app.html` alone has no doctype). `get_artifact` for the live version, then `publish_files` with `slug`, `base_version` and that file as `index.html`. Its database carries over. Say you updated it, not that you published it.
6. Take what shipped out of `NEXT.md`, and put in what's waiting now.

## Design

**Motion comes in two sizes.**

*Everyday* (pages, sheets, switches, keys, ticks): felt more than noticed. In answer to a tap, about 200 ms (`--t`, `--ease`; leaving about 120 ms), small moves, never looping. Logging a set moves straight on.

*The big moments* (crossing off a day, every rep past your best, a cheer landing, the week's winner, Party, the end of the test) are why people come back, and get everything: light, weight, sound, haptics, each one different. The owner: "really put some oomph in those celebration animations, I want to be blown away!" `docs/counter.md` and `docs/feel.md` have what's there.

Both: `transform` and `opacity` only (or a canvas or shader), because animating width, height or position stutters. Change a class on an element that stays instead of rebuilding it. Everything calms down under `prefers-reduced-motion`, and nothing gets in the way of the next tap.

**Words.** Say less, the way other apps do. **No articles in buttons, labels and short lines, and no full sentence where a few words do** (the owner, v1.17: "No need to be so grammatically correct in buttons/copy, for example, 'Hide the leaderboard' in this app would be 'hide leaderboard' in others"): "Hide leaderboard", "Send link", "Add exercise", "Restore backup", "Stops when you do." Don't reassure ("nothing is deleted", "not your data"), don't explain what's on the screen, don't cheer ("Showing up was the hard part"), and don't say how a thing works unless they'd be stuck without it. **A number or a date always says what it is, right beside it**, and the same thing has the same name on every screen (the owner, about "A day.": "out of nowhere also makes no sense"). Read each line on its own, as someone seeing it for the first time. Don't string facts together with " · " separators or stack counts into a line ("5 lifts up · 3 new bests · 1 down"): the owner finds that hard to read and a tell of machine-written UI. Use one short sentence, and show the rest as a picture, a mark or a number in its own place. `bench/tests/words.mjs` checks all of this.

**Look.** `DESIGN.md` is the reference: "Cross it off", a tear-off day calendar on the wall. Three surfaces only (the wall, paper sheets with a faint grain, the squares of the hundred), square corners, rules instead of cards, Bodoni Moda for the big numbers and Schibsted Grotesk for everything else, sentence case, nothing below 13 px. Colours mean one thing each: **red = done** (a day crossed off, a ticked task, Done and Finish, the active tab), **blue = not there yet / what you're editing**, **green = goal met**, **yellow = a new best** (a highlighter stroke only). Over a limit or a lift going down is ink with ▼, never red. Dark mode: the room goes dark and the paper stays paper (`.paper` remaps the tokens to print colours). Onyx: everything is black, paper included (see Appearance). Tokens live on `:root` in `app.html`, light and dark. Look at real screenshots of what you changed before the owner does.
