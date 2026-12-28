# Updates and sharing

How a new version reaches the phones.

**One version at a time, for everybody at once** (the owner: "no need for a beta or beta settings anymore, we are all on it"): the APK, the iPhone web app and, republished by hand, the artifact. No one tries it first, so test fully before pushing `android/VERSION`.

### By itself (v1.19, the owner's ask: "make updating take as few taps as possible")

`Update.java` has the steps, `UpdateJob.java` runs them while the app is closed. Three jobs, each when it costs the least, none on a low battery:

| Job | When | What |
|---|---|---|
| `CHECK` 101 | every 6 hours, any time in the last 3 | asks GitHub for the latest release, with the last answer's `ETag`: the same one is a few bytes. The page looks too, each time it opens, and says what it found (`updateFound`) |
| `GET` 102 | on Wi-Fi; after two days without, on anything | downloads that release's own file to `noBackupFilesDir/update/`, going on from where an earlier try broke off (`Range`). Kept only when the size, GitHub's `sha256`, the package, the version and the signing key are right |
| `PUT` 103 | the phone has been put down (`setRequiresDeviceIdle`); after three days, any time its screen is off | sets a copy of everything aside, then installs |

- **Without a tap:** Android 12 and up lets an app update itself (`USER_ACTION_NOT_REQUIRED`, `UPDATE_PACKAGES_WITHOUT_USER_ACTION`), as long as installing from this app is allowed (once, by hand). Where it still wants a tap, `STATUS_PENDING_USER_ACTION` turns into "is ready", with Install, as before v1.19. That also happens on Android 11, and with Settings → Updates → **Update automatically** off (`settings.autoUpdate: false`, `updateAuto()`).
- **Never in the middle of something:** `Update.free()`: the app isn't on the screen, the screen is off, no workout is on the lock screen (`Live.going()`), and the page's hold is over. As it's left, the page says what's going and until when (`going()`, `updateHold()`: a workout 90 minutes from its last set, a party 4 hours, a test 1 hour, a count half an hour). A tap on Update in the middle of one says "Finish your workout first".
- **Everything is copied first:** the newest backup goes to `Download/100 Days Hard/100-days-hard-before-update.json` (`Update.keep()`, one file, the last update's). No copy, no update. By a tap, what the page had a second before is also handed to the new version (`hand()`, `updateBefore()`, `fromBefore()`): the browser part writes to the disk a few seconds late, and Android closes the app the moment the new one is in. Only days newer than what's there come in.
- **After:** `UpdateReceiver` (`MY_PACKAGE_REPLACED`) or the page as it opens, whichever is first, runs `Update.replaced()`: "The … update is in", without a sound when it went in by itself. Tapping it opens what's new (`newsOpen()`), which is this version's section of `CHANGELOG.md`, put in the page (`NEWS`) and in `news.json` by `tools/wrap_page.py`. With the app on the screen, a note on Now says it instead. Android doesn't let an app reopen itself, so after a tap the note says "The app closes. Open it again".

### When something stops it

- `Stop.java` says who (`who()`: from Android's answer, whether Auto Blocker is on, Advanced Protection, a managed phone, the permission), has the words once for the note, the notification and the toast (`says()`), and opens the screen that puts it right (`open()`): Auto Blocker, Play Protect, the install switch, storage, developer options, Advanced Protection.
- **Not over and over:** it's written down for that version (`stop`), and the jobs are gone until someone taps, or the phone says it's been put right. A new version starts afresh. A damaged download is fetched again without a word, twice at most.
- **In the app** (`stoppedBy()`, `goStop()`, `updateBack()`): the note names it, and after 1.5 s the phone goes to that screen by itself, once, with a toast saying what happened and what to do. The button does the same. If the app is still on the screen 1.6 s later, the note says the way in words, and the button opens the nearest screen every phone has. Coming back tries once. From a stop with the app closed: the notification, then the same.
- **Auto Blocker** stops every install from outside the app stores, no app can switch it off, and Samsung documents neither its switch nor its screen: `AutoBlocker.java` looks for the switch by name among the settings an app may read, and for the screen among the ones the package `com.samsung.android.rampart` has. On the owner's phone the switch can't be read, so **it's never guessed at when the person may have said no** (v1.12.1: it was blamed while off): "Update cancelled. If Auto Blocker stopped it…". It's "may have stopped" when Android refused without anyone being asked. A phone without the 30 minutes (before One UI 8.5) gets "Turn Auto Blocker back on" once, after the update, if it was seen on and then off (`hundred-days-hard.blockerOff`).
- After Android's prompt `watchInstall()` asks the installer every second (`updateStep()`): "waiting" for an answer, "going" (its progress is past 0.85) or "gone". It only counts as ended after a minute without an answer, or 4 s after it's gone (`updateEnded()`).
- **Google's check of who made an app** (`developer`): from 2027 everywhere, Android will refuse updates from outside the stores by makers who haven't registered; registering for up to 50 phones is free (developer.android.com/developer-verification). The owner has to decide.

### Trying it

`bench/tests/blocker.mjs` has the page's side, `bench/phone/update.sh` the phone's: two versions signed alike on a simulator (`phone.sh` sets it up). A normal update, one cut off halfway, one mid-workout, one by a tap, everything that can stop it, the screens that put it right and those that won't open. After any change to `Update.java`, `UpdateJob.java`, `UpdateReceiver.java` or `Stop.java`, run both: a version that can't update itself leaves everyone behind. What it can't show: Samsung's own Auto Blocker, Play Protect, and how soon a real phone counts as put down.

- The release's name and description come from the changelog heading, which the workflow puts in the release's name (`relParts()`, `UpdateJob.words()`). Only that release's own file is ever downloaded: right after a release, GitHub's "latest" link can still hand over the one before.
- **The web app** opens from its own stored copy at once, on any connection or none, and fetches a newer page in the background, so an update shows one open later (`sw.js`; the copy is only replaced by a complete page of the same or a later build, `<meta name="build">`).
- **Sharing:** Settings has "Share with friends": the code for `https://xxytham.github.io/hundred-days-hard/get/` as big as the screen allows (`SHARE_QR`, drawn once and kept in the page, so it needs no connection; if the address ever changes, make a new one and scan it to check), then Send the link and Copy it. Releases and Pages only work for friends while the repo is **public**.
