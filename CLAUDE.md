# 100 Days Hard — notes for Claude

A gym tracker for a 100-day challenge, built for the owner and shared with friends. One HTML file (`app.html`) is the whole app. It ships three ways:

1. **Installed Android app (main one the owner uses).** `android/` wraps `app.html` in a WebView APK, locked to portrait (`screenOrientation`; the web manifest says portrait too). Data lives on the phone. Samsung Health numbers arrive through Health Connect.
3. **iPhone home-screen web app** for friends, at https://xxytham.github.io/hundred-days-hard/ (GitHub Pages, built by `web/build.sh`). Data lives in that phone's browser storage. The friends' download page is `/get/`.
2. **Claude artifact (web).** https://claude.ai/artifact/XAhfUhWMsa4JCgrTkEJTEE, published from `app.html`. Data lives in the artifact's database under the owner's private `data/users/<id>/` path.

**Design:** the app follows `DESIGN.md` ("Cross it off": a tear-off day calendar on the wall). `ROUND2.md` is the plan for v2.0 (a fresh design among it); read it before working on that. Read `DESIGN.md`, and load the `ui-unslop` and `unslop` skills (`.claude/skills/`), before changing anything the owner sees. `REDESIGN.md` is the record of the redesign that shipped as v1.0: its rules on what must not change still hold.

## How the owner works with you

The owner is not a programmer and reads on a phone.

- **The one rule, for replies and for every word in the app: keep it simple and, more importantly, direct. Don't explain what they can already see.** The answer first, in plain words, short. Real numbers, even when they're not flattering. Say what you couldn't test on a real phone.
- **Wait means wait.** When they plan, take notes, say "don't build yet", "I'll approve it" or that more messages are coming, nothing about the app gets built, pushed or released until they clearly say go ("go", "go ahead", "build it"). Answers, comments and new ideas in between aren't a go, and neither is silence. Read, search and draw meanwhile, and keep every wish in their own words (`NEXT.md`, Waiting). Once they've said it all, end with the plan and one question. A go covers the plan as it stands then: build it all, test it and release it as one update, without asking again.
- **Otherwise:** a question, or "investigate", gets an answer and what you'd do about it, not a change. A plain request to change something is its own go: it joins the update being made, or ships by itself when there's none. Small things a go leaves open, you decide, and say what you chose.
- **A new look is drawn first** (an artboard or pages to tap through) and built once they've picked, even after a go. A new switch or line in the look there is isn't one.
- **One update, not a pile of small ones.** Few things finished beat many half done. Something obvious you notice on the way goes in; anything that's a matter of taste, you ask.
- **Challenge a plan you'd do better**, in a line or two, with a recommendation. Not a list of options.
- **Risky, or can't be undone: leave it for them.** Data, keys, the server, anything public.
- **When they're asleep or away, never ask.** Ask everything before they go, carry on after a usage reset by yourself (`send_later`), push unfinished work to the branch `backup/night`, release what they said go to and nothing else, and settle matters of taste yourself. Have one short message ready: what's new, what to try first, what couldn't be tested, what they have to decide.
- **Never blame or claim what you can't prove.** Auto Blocker was once blamed while it was off. When something has to be done outside the app, the app says exactly where, and opens it.
- **A correction counts everywhere.** Fix it, look for the same thing on every screen, and make it a test (`bench/tests/words.mjs` for wording), so they never have to say it twice. Only what changes how you work goes in this file; it's read by every chat and every helper, so keep it short.

## Working without waste

From an audit of the chat that made v1.9 to v1.19 (2026-12-28).

- **One chat per update** (`NEXT.md`). That chat reread 467,000 tokens at every step by the end; a new one starts at about 60,000.
- **Never wait inside a command.** Long tests, builds and releases run in the background while you do something else, and nothing is polled with `sleep`: a third of all tool time went there. A helper that sits idle for five minutes sends everything it knows again.
- **Helpers:** a lookup goes to a small model. A fresh pair of eyes goes over a big release before it ships: the code and what it's meant to do, not what you think of it (one found 9 real problems in 15 minutes). Building is yours: the app is one file, and merging several people's work costs more than it saves. If a helper does build, give it one small job in a worktree of its own. Stop helpers nobody is waiting for.
- **Faster:** measure, take the worst thing first, keep only what's measurably better, and give the real numbers (`ROUND2.md`, `bench/`).

## Ground rules

- **No personal data in code.** Friends install the same app, so defaults stay generic (no goals, generic tasks, start date = today). The owner's own goals and settings live in their saved data, not in `defaultGoals()`/`defaultSettings()`.
- **Never lose the owner's data.** Every change to the stored format needs a migration in `normalizeDay()` (or the matching loader), and old backups must still restore.
- **One odd day never costs the others:** a day that can't be read is kept as it is, and a whole copy that can't be read is put aside (`hundred-days-hard.v1.unread`) before anything is written over it (v1.9-beta.8). Code that runs while saved days are being read in (`normalizeDay()` and what it calls) can't use anything defined further down the script.
- **Never make a new signing key.** The APK is signed with the key in the `KEYSTORE_B64` Actions secret. A different key means the phone refuses the update unless the app is uninstalled, which wipes its data. `android/build.sh` refuses to sign without the real key; use `TEST=1` for local test builds.
- **Bump `android/VERSION` (`code` +1, `name`) for every release** and add a `## v<name> · <Name>: short description` section to `CHANGELOG.md`. **Every update has a name of its own, in plain words, about what's in it (the owner, v1.13: "steer away from the metal, let's just call each update something unique, like the X update, or Revamped X, or Modified X behaviour, added X").** One to five words, the first with a capital, then a colon and a space, or the app reads it all as a description (`relParts()`, `UpdateJob.words()`). It's printed large in the note on Now ("**The Party update** is ready"), the notification and Settings, so keep it under about 28 letters. v1.9.1 to v1.12.1 were metals; no more. Pushing a VERSION change to `main` makes GitHub Actions build and publish the signed APK as a Release. **There's one version for everybody at once, so test fully first.**
- After changing `app.html`, also republish the artifact (see below) so both versions stay the same.
- **Two surprises are hidden in the app** (`EGGS.md`). Never tell the owner where, and never hint at it in the app or the changelog.

## Where things are written down

Read the file for what you're about to change; you don't need the others. Each says what's newest at the top.

| File | What's in it |
|---|---|
| `docs/now.md` | Now: the day sheet, the week, the list, tasks and targets, crossing off, the number pad |
| `docs/counter.md` | The counters (push-ups, squats, sit-ups, …), the celebrations past your best, Party, the training sheet |
| `docs/feel.md` | Haptics (every tap answers; `Feel.java`) and the four sounds. **Before adding a button, a page or anything that lands** |
| `docs/test.md` | The fitness test: stations, the rest, how the number is worked out and from which published tables |
| `docs/workouts.md` | The plan, the workout log, the loaded bar, rest, the lock screen, the breakdown, splits |
| `docs/head-to-head.md` | The Leaderboard, cheers, the belt, stakes, pairing, encryption, the server (rules: `LEADERBOARD.md`) |
| `docs/history.md` | History's pages, the charts you can touch, strength, goals, compare, all that fuel |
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
| `ROUND2.md`, `REDESIGN.md` | Records of the two big rounds; their numbers and rules on what must not change still hold |

When you change how something works, change its file too, and take out what's no longer true instead of adding "since".

## File map

| Path | What it is |
|---|---|
| `app.html` | The whole app: CSS tokens at the top, the markup, then scripts: TweetNaCl, `FX` (celebrations), `MOVE` (counting by movement), `SND` (sounds), `PAPER` (paper), and the app itself last. Written as an artifact page (no `<html>`/`<head>`; the artifact host and `build.sh` add them). The app's script has no template literals, and what runs while saved days are being read can only use function declarations. |
| `android/build.sh` | Wraps the page, then builds the APK with Gradle (`android/build.gradle`, Android Gradle Plugin, `./gradlew`). `TEST=1` signs with the debug key. Downloads the SDK via `setup-sdk.sh` if missing (needs `dl.google.com`); Gradle needs `services.gradle.org`, `dl.google.com` and Maven Central (Maven Central sometimes answers 429; just run again). Gradle was added for the Gemini Nano library (`com.google.mlkit:genai-prompt`), which brings Play services and Kotlin libraries. Since v1.9-beta.9 the build leaves out library code and resources nothing uses (R8, `android/proguard.pro`; 10.8 MB → 3 MB). Nothing is renamed or rewritten, and the app's own classes and ML Kit are kept whole; a new library that looks things up by name needs its own `-keep` line. |
| `android/res/` | App icon (`drawable/ic_app.xml` on `@color/icon_bg`, the paper; `ic_app_mono.xml` for themed icons; `ic_stat.xml` for notifications), launch screen (`ic_splash.xml`, a small day sheet, with a `drawable-night/` copy; theme in `values-v31/themes.xml`), the font for the widget and the notifications (`font/bodoni.ttf`, Bodoni Moda 900, letters and digits). All of these are generated by `tools/make_icon.py` from the bundled Bodoni Moda; edit the script, not the files. Also the widget layout, colours (`values/`, `values-night/`) and the shortcut icons (`sc_push/pull/legs.xml`, used by position; the shortcuts themselves are dynamic since v1.4, see Home-screen shortcuts). |
| `android/src/.../*.java` | The native side: `docs/android.md`. |
| `android/assets/fonts*` | Bundled Bodoni Moda and Schibsted Grotesk (variable, latin) so the APK works offline. `assets/index.html` is generated, not committed. |
| `bench/` | Measures the app and checks it: `bench.mjs` (speed, against any older version), `flame.mjs` (flame graphs), `pair.mjs` (the head to head on two phones), `party.mjs` (a party on several), `same.mjs` (two versions draw, save and send exactly the same), `saved.mjs` (tries to lose data). `seed.mjs` makes up the data, `lib.mjs` stands in for the phone. `tests/run.sh` runs every check (about 8 minutes, in the background). `phone/` is an Android 15 simulator and what runs on it, the app updating itself first of all (about 10 minutes to set up and start, 10 more for its test). Not part of the app's build. See `ROUND2.md`. |
| `tools/artifact.py`, `tools/check_release.sh` | The page for the artifact; and, after a push, whether the release is there, signed with the right key, and the web app new. |
| `tools/wrap_page.py` | Wraps `app.html` into a full document with bundled fonts, without comment lines and indentation. Used by both builds. Puts this version's section of `CHANGELOG.md` in as `NEWS` (what's new, shown after an update) and, for the app, in `news.json`. For the Android app the script goes into `app.js` beside the page (compiled on another thread while the page is laid out); `--pwa` keeps it in the page and adds the home-screen tags, the build number and the service worker. `app.html` has to keep its shape (theme script, `<style>`, markup, one big `<script>` last), and the script no template literals, or it isn't slimmed. |
| `web/` | iPhone web app pieces: `manifest.webmanifest`, `sw.js` (offline cache), `icons/` (rendered from `tools/make_icon.py`'s preview SVG), `get/index.html` (the download page, v1.10: what someone sees after scanning the code. Black, one screen, nothing to scroll: the name, a real picture of the app, one button for the phone they're on; the steps come once it's tapped, over the same screen, and Back closes them. A computer gets the code to scan. On a Samsung the first step is turning off Auto Blocker, `#blocker`, since it stops the install and a page can't open it. Added to an iPhone's home screen from there, it opens the app itself), `get/app.webp` (that picture, made by `node bench/shot.mjs` with made-up data; make it again when Now changes a lot), `build.sh` (outputs `dist/web`, fills in the version and the code). **A push that touches `web/` starts a build**, so keep it with a release. |
| `server/` | The head to head's server (see Head to head): `board.js`, `schema.sql`, `test.mjs`, `local.mjs` (the server on this computer), `deploy.sh`. Not part of the app's build. |
| `.github/workflows/build-apk.yml` | On a change to VERSION, the workflow or `web/`: `build` job signs the APK and makes a Release (assets `100-days-hard-v<name>.apk` and a fixed-name `100-days-hard.apk`, so `releases/latest/download/100-days-hard.apk` is always newest), and the `web` job deploys `dist/web` to GitHub Pages. |

## What goes wrong if you don't know it

- State changes call `save(id)`, or they're only kept once the app is left (`docs/data.md`).
- Three places: Now (`view === "today"`), Leaderboard (`"race"`), History (`"history"`). **A tab brings its place back as you left it** (`placeGo()`, `places`): same scroll, same page, nothing slides or plays again (the owner, v1.13). A page opened from a number on Now is a look aside, and History stays on its first page. Pages rebuild with `render()`; anything that plays has to know what was already seen.
- Work with `dayTypes()`, `ALL_TYPES`, `typeName()`, never the words push, pull and legs (`docs/workouts.md`, Splits).
- A day's weight is read with `weightOf(day)` and written with `setWeight()`.
- Dates from an earlier round go through `dayRef()`.
- Every tap answers in the hand (`tapFeel()` sees to that); what lands on the screen calls `feel()` as it lands. While push-ups are counted the phone neither buzzes nor makes a sound (`docs/feel.md`).
- Nothing may be underlined to say it can be pressed: a printed key, a whole row, or an arrow in place.
- Text on notifications only in `@color/note_ink`, `note_dim`, `note_bg`.
- The owner's phone: Onyx, 130% text, 412 px wide. Check 360 px at 150% too.

## Seeing the owner's progress

- **Web version:** `ArtifactData` `list` on collection `data/users/me` for the artifact URL above. Documents are `settings`, `goals` and one per date.
- **APK:** ask the owner to send a backup (Settings → "Send a copy to Drive or email") and attach the JSON to the chat.

Treat that data as the owner's private health info. Read it to help them, and never paste it into the repo or the published page.

## Shipping a change

1. Edit `app.html` (and `android/` if native code changes).
2. Regenerate test pages with `python3 tools/wrap_page.py android/assets/index.html` and `web/build.sh` (serve `dist/web` with `python3 -m http.server`). Test in Chromium with Playwright at 412×915 (the owner has a Samsung S25 Ultra). To exercise APK-only paths, inject a fake `window.AndroidBridge` with an init script (see the methods in `MainActivity.Bridge`). Check for page errors, and take screenshots for anything visual (screenshots and one-off scripts stay in the session's scratchpad; a check worth running again goes in `bench/tests/`). Before a release, all of it: `bash bench/tests/run.sh`, `node server/test.mjs` if the server changed, and `bench/phone/update.sh` if anything about updates did.
3. Optionally `TEST=1 android/build.sh` to check it compiles (the first Gradle run downloads a lot; later runs are quick). Don't hand that APK to the owner; it won't install over theirs.
4. Bump `android/VERSION`, add the changelog section, commit, push to `main`. That triggers the "Build APK" workflow, which publishes the signed APK to the repo's Releases page. The owner installs it over the old one.
   - Claude sessions can push `main`, but can't push or delete tags, view Actions runs, create releases, or set secrets (the session's GitHub proxy blocks those). Reading releases does work, so run `tools/check_release.sh` in the background after the push: it waits for the build, and checks that the APK's signer SHA-256 is `9851d428…fb26b`, its version, that it opens, and that the web app is new. If a build is missing, ask the owner to check the **Actions** tab, or the **Releases** page at https://github.com/Xxytham/hundred-days-hard/releases, and to use **Run workflow** on "Build APK" if a build needs re-running.
5. Republish the web version: `Artifact` read of the URL first, then publish `app.html` with `url` set to it. Keep capabilities `{db: {}, user: {}, downloads: true}`. In a session with the `claude-artifacts` tools instead: `get_artifact` for the live version, then `publish_files` with `slug` and `base_version` and `dist/artifact/index.html` from `python3 tools/artifact.py` as `index.html` (`app.html` alone has no doctype). Capabilities carry over. Say you updated it, not that you published it.
6. Take what shipped out of `NEXT.md`, and put in what's waiting now.

## Design

**Motion.** Every animation follows the same rules, so none of them draw attention to themselves:
- Only in answer to a tap, never looping or idle.
- Short: about 200 ms (`--t`), easing out with `--ease`; leaving is quicker (about 120 ms) than arriving.
- Small: moves of about 10 px or one slot, scale no lower than 0.95.
- Cheap: animate `transform` and `opacity` only (a short color fade on a small element is fine). Never animate width, height or position, which force layout every frame. For bars, scale them with `scaleX`.
- Keep animating elements in the DOM and change a class, rather than rebuilding them; new elements skip their transition.
- Everything is switched off under `prefers-reduced-motion`.
Deliberate exceptions: the crossed-off coach note (the plate colours running and the code-style typing, once a day, asked for; see `DESIGN.md`), the TNT heap and its Easter egg (rare, and asked for), and the food bars and the self-ticking task checkboxes count up over about 700 ms, driven by requestAnimationFrame (number, `clip-path` width and color together), because the owner wants to watch them fill.
The pull-to-refresh spinner turns only while Samsung Health is being checked (at most 8 s), and the coach's barbell loader runs only until its first words arrive (usually a second or two), after which its words ink in as they're written.
Logging a set moves straight on (no animation). Current uses: crossing off a day (the marker stroke, the jolt and the paper scraps, about 1.5 s, the one big moment), moving between days (`turnSheet()`), keys pressing in (`scale(0.96)`), a tick popping in, the + menu (fade and rise, staggered 30 ms, + turns to ×), a Settings switch's knob and an opening Settings row, the coach's ⋯ menu (fade and small drop), the goal strip slide, the food box fill, the sheet rising, rows sliding aside while you drag an exercise, and the Progress focus fading in.

**Words.** Say less, the way other apps do. **No articles in buttons, labels and short lines, and no full sentence where a few words do** (the owner, v1.17: "No need to be so grammatically correct in buttons/copy, for example, 'Hide the leaderboard' in this app would be 'hide leaderboard' in others"): "Hide leaderboard", "Send link", "Add exercise", "Restore backup", "Stops when you do." Don't reassure ("nothing is deleted", "not your data"), don't explain what's on the screen, don't cheer ("Showing up was the hard part"), and don't say how a thing works unless they'd be stuck without it. Don't string facts together with " · " separators or stack counts into a line ("5 lifts up · 3 new bests · 1 down"): the owner finds that hard to read and a tell of machine-written UI. Use one short sentence, and show the rest as a picture, a mark or a number in its own place. (Older screens still have a few " · " lines; reword them when you touch them.)

**Look.** `DESIGN.md` is the reference: "Cross it off", a tear-off day calendar on the wall. Three surfaces only (the wall, paper sheets with a faint grain, the squares of the hundred), square corners, rules instead of cards, Bodoni Moda for the big numbers and Schibsted Grotesk for everything else, sentence case, nothing below 13 px. Colours mean one thing each: **red = done** (a day crossed off, a ticked task, Done and Finish, the active tab), **blue = not there yet / what you're editing**, **green = goal met**, **yellow = a new best** (a highlighter stroke only). Over a limit or a lift going down is ink with ▼, never red. Dark mode: the room goes dark and the paper stays paper (`.paper` remaps the tokens to print colours). Onyx: everything is black, paper included (see Appearance). Tokens live on `:root` in `app.html`, light and dark. Run the `ui-unslop` review pass on 412×915 screenshots before showing the owner anything.
