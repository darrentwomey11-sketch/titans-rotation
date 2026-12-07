# Titans Rotation

Fair-minutes rotation planner for the Spring Lake Titans travel basketball team.

- Mark who's at the game, build a rotation (4 core + 1 developing on the floor, 5th quarter for developing players).
- Five game plans: Even, Lean top, Win now, Mixed (two developing players on the floor for about half the game), and Growth (core players sit more so the next leaders run the floor with the newer players).
- Game screens never show player levels or notes; those live behind the coach-only panel on the Roster tab.
- Live mode steps through each sub; mark a player hurt and the rest of the game re-balances.
- Share live board (Rotation tab) texts the assistant coach a link to a live sub board both phones share (Firebase):
  she can step through subs, type the score, and mark a player hurt or put her back. No tabs, no plan, roster or
  settings changes, no suggestions; the Firebase rules enforce that too. One link for the whole season.
  Setup: [ONLINE-SETUP.md](ONLINE-SETUP.md).
- Add to Home Screen to use it like an app. Works offline after the first visit.

The app opens with the team roster built in. Changes the coach makes and season minutes are stored only on the phone using the app.

## Checking the rotation rules

`tools/audit.sh` runs the rotation engine from `index.html` over every game format, plan, start/finish choice and
attendance (default: up to 1 player missing), plus a player getting hurt at every stretch. It reports minute
falloffs (a player with no real-game minutes, a lower level out-playing a higher one by more than a stretch, uneven
minutes inside a level) and floor rules bent to avoid them. Run it on a Mac before shipping engine changes:

```sh
tools/audit.sh        # full squad + any 1 missing, about 4 minutes; must print PASS
tools/audit.sh 0 -v   # full squad only, with examples, a few seconds
tools/audit.sh 3      # up to 3 missing, about 30 minutes
```
