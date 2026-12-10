# Agent notes

Shared kit for Joe W Davies' daily games (Statle, Trainle, Peakle and more).

## Rules for changes

- **Games ask, the kit provides.** If a game needs something the kit lacks,
  add it here as an option. Do not work around it in the game, and never edit
  the copy in a game's `node_modules`.
- **Never change what other games see.** Statle and Trainle consume this kit.
  New props are optional and default to the old behaviour, and existing
  strings are not reworded. Add a test for the default as well as the option.
- A game pins the kit by git tag (`github:joewdavies/minigame-kit#vX.Y.Z`).
  Changes reach a game only when it bumps the tag, so a tag is the release.
- New user-facing strings need all four languages in `src/i18n/strings.ts`.
- Make sure CI passes, and update the tests to match any change in behaviour
  (add tests for new options and for the unchanged default). Check
  `.github/workflows` for what CI runs and run the same commands locally.
- Before pushing: `npm run typecheck`, `npm test`, `npm run lint`,
  `npm run check:tokens`.

## Options added for Peakle (direction-only clues)

- `GuessList` / `GuessRow` / `HowToPlay`: `directionOnly`. Shows the name and
  direction only. The proximity reveal bar is skipped (it would give the
  proximity away): the guess is announced and `onFinalRevealDone` fires after
  `durations.revealSettle`. The direction grid is `DIRECTION_GRID`.
- `AnswerCard`: `detail`, a quiet line under the answer (Peakle: height and
  country), and `moreGames={false}` to place `MoreDailyGames` elsewhere. The
  answer is the headline and has no label: the player knows what they sought.
- `ResultShare`: `directionOnly`. One arrow per guess (`directionLine`), no
  proximity squares, and no percent in the first line (`percent` is optional in
  `buildShareText`).
- `AnswerCard`: `showFlag` (default true) hides the country flag on a win.
- `useMapCrosshair` and `Crosshair` (`src/map/mapCrosshair.tsx`): keyboard and
  screen-reader pointing for a game's own map (kit issue #4).
