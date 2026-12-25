# The weekly leaderboard: plan

Status: **proposed on 2026-12-25, waiting for the owner's picks** (bottom of this file). Nothing here is built. It replaces the Climb / Strongest board of v1.9-beta.4, which must not go into a final release: the owner said its points "make less sense than you think".

Artboards: https://claude.ai/artifact/6iMxi3Bqir3FyxmhLxwcEK (the owner's private canvas, made-up names).

## What the owner asked for

- Like Samsung Health's Together: it starts over regularly. Weekly for now, because a month leaves room to fall behind and to forget it.
- Points about what the app is for, not strength percentages.
- Celebrate people doing well, including how much weight they've lost or gained.
- The explanation shows when you first open the board.
- The board gets a place at the top, anywhere but the corner opposite the day sheet.
- Better animation and style, a countdown, an event at the end of each week, and notifications that don't get lost.
- Patch what makes people quit without meaning to. Fewer buttons, more features.

## The week

- Monday to Sunday, everyone from 0. One clock for everybody, so the week closes at the same moment.
- **Out of 100.** Each day is worth 10, by the share of that day's tasks done (5 of 6 = 8). The first 4 workouts are 5 each. The first 2 new bests are 5 each. 70 + 20 + 10.
- Caps are deliberate: a fifth workout earns nothing, so nobody trains hurt for points. Ties share a place.
- Everything counted works on an iPhone without a watch. Strongest stays in Stats, How you compare.
- Guards: at least 3 tasks to join; adding or removing a task counts from the next Monday; a closed week can't be edited; a new best uses the old rule (over 10% needs a second session). Ticks are still on trust. Keep the watch mark on a person's page.
- **All of us:** days crossed off by everyone, against 5 per person. Whoever is last still adds to it.

## Screens

1. **Strip at the top of every tab**: your place, the gap to the person ahead, days left. Tap for the board. It replaces the board on Progress. Before joining it is one line inviting you.
2. **First open**: the 100, in three pictures. After that it's behind "How it works".
3. **Join**: nickname and switches for what others see. Weight change starts off and shows only the change, never the weight. It only appears when it goes the way of that person's own goal, and never for losing faster than the coach's healthy pace. Anyone who joined the old board is asked again, because they were told weight never leaves the phone.
4. **Board**: your place, days left, one line on the next step, a row per person with seven squares, All of us, the latest win.
5. **Person**: their seven days, workouts, new bests, past weeks, Cheer.
6. **Wins**: weight, new bests, runs, rowing, each with Cheer (tally marks). No comments, so nothing to moderate.
7. **Sunday night**: hours left, and only the people right above and below you.
8. **Monday**: what everyone did together, then the winner, then a line for each person, then the new week. Plays once, on first open. Past weeks are kept.
9. **After 2+ days away**: what you've done so far and one task to start with. Never a list of what was missed.

## Notifications

One a day at most, their own Android channel, none at night. Monday results at the usual wake-up, again that evening if unopened. Someone passed you. Cheers, gathered into one. Sunday 8 PM, what's left. Unopened news also stays on the strip and the widget until seen.
Android: the hourly `SyncJob` asks the server. iPhone: Web Push from the Worker (home-screen web apps, iOS 16.4+), which would be the first notifications iPhone friends get.

## Where people quit, and the patch

| Moment | Patch |
|---|---|
| A streak breaks and shows 0 | Show days crossed off (never goes down) first, the run second |
| Falling behind | Everyone restarts on Monday |
| Being last | Show the next step and the group total, never "6th of 6" as a headline |
| A few days away | The After days away screen |
| Day 100 is done | Lead straight into round 2, with the weekly board carrying on |
| Nobody notices the work | Cheers, and a line for everyone on Monday |

## Order of work

1. Server (weeks, days, wins, cheers) and the new board, strip, first open and join. Beta.
2. Wins, cheers, person page, Monday event, Sunday night. Beta.
3. Notifications on Android, then iPhone. Beta.
4. Fewer buttons: go through every screen, one main action each. Own artboards first.
5. Final release for everyone, with the push-up counter, Appearance and Onyx from the 1.9 betas.

## The owner's picks

- [ ] Board direction: A week chart (recommended), B towers, C height marks
- [ ] Points: 70 days, 20 workouts, 10 new bests
- [ ] Weight change off until each person turns it on (recommended), or on for everyone who joins
