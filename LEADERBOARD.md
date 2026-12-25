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

## How the board talks (owner's feedback on the first drawings)

- **Never explain what the board already shows.** No "Finish today and you're level with Theo", no "5 points behind". Show the scores side by side; people work it out.
- **No big number with a caption under it** ("3rd / this week", "3 days / until Monday", "31 / days crossed off"). The owner calls it an AI cliche. A number sits in its row; a picture replaces the sentence.
- **No place number for 1st to 5th**, the order shows it. From 6th on, a small number before the name.
- **The clock** is the heading: `3d 04h 12m`, then `41:20:36` ticking in the last 48 hours, then `42:10`, larger, in the last hour. No words with it.

## Screens

1. **Score strip at the top of every tab**, like the score on a sports broadcast: the person ahead, you, the person behind, the clock. Tap for the board. It replaces the board on Progress. Before joining it is one line inviting you.
2. **First open**: Points, one full bar and three rows. After that it's behind the ?.
3. **Join**: nickname and switches for what others see. Weight change starts off and shows only the change, never the weight. It only appears when it goes the way of that person's own goal, and never for losing faster than the coach's healthy pace. Anyone who joined the old board is asked again, because they were told weight never leaves the phone.
4. **Board (D, Race)**: the clock, a row per person with one bar out of 100 (red days, faded for part-done ones, white workouts, yellow new bests), an arrow for a place gained or lost since yesterday, then the latest wins. Over about 9 people: the top 5, then the rows around you.
5. **Person**: their bar, their seven days with each day's points, workouts, new bests, past weeks, Cheer.
6. **Wins**: a row each: name, what, the figure, and the cheer button (tally marks). No comments, so nothing to moderate.
7. **Sunday night**: the same board with the clock grown large.
8. **Monday**: the week replayed day by day (bars grow, rows change places), then the winner, then a line for each person. Plays once, on first open. Past weeks are kept.
9. **After 2+ days away**: Welcome back and their hundred. Never a list of what was missed.

## Notifications

One a day at most, their own Android channel, none at night. Monday results at the usual wake-up, again that evening if unopened. Someone passed you, and Sunday 8 PM, both drawn as the bars of the people around you. Cheers, gathered into one. Unopened news also stays on the strip and the widget until seen.
Android: the hourly `SyncJob` asks the server. iPhone: Web Push from the Worker (home-screen web apps, iOS 16.4+), which would be the first notifications iPhone friends get.

## Where people quit, and the patch

| Moment | Patch |
|---|---|
| A streak breaks and shows 0 | Show days crossed off (never goes down) first, the run second |
| Falling behind | Everyone restarts on Monday |
| Being last | A small number at most, the bars show how close the next person is, and cheers |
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

- [ ] Board direction: D race (recommended), A week chart, B towers, C height marks
- [ ] Points: 70 days, 20 workouts, 10 new bests
- [ ] Weight change off until each person turns it on (recommended), or on for everyone who joins
