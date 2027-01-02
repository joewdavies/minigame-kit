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
  country). The
  answer is the headline and has no label: the player knows what they sought.
- `ResultShare`: `directionOnly`. One arrow per guess (`directionLine`), no
  proximity squares, and no percent in the first line (`percent` is optional in
  `buildShareText`).
- `AnswerCard`: `showFlag` (default true) hides the country flag on a win.
- `AnswerCard`: `shareFirst` (default false) puts `share` before the card in the markup, so in Tab and reading order too. Not CSS order.
- `useMapCrosshair` and `Crosshair` (`src/map/mapCrosshair.tsx`): keyboard and
  screen-reader pointing for a game's own map (kit issue #4).

## Options added for Crossworld (a game with no country and no guesses)

All optional; the defaults are the old behaviour and are tested.

- `useDailyRound<State>`: the round of `useDailyGame` (save by day, resume,
  record once finished, scroll to the result, midnight reload) with an opaque
  `State`. The game gives `initial`, `status`, `record` (and `parse`, `finish`).
  `useDailyGame` is built on it.
- `GameResult`: `score` and `detail`. `buildRecord` needs no country or
  guesses (they are `''` and `[]`); a backup record with no country is valid
  only with a `score`.
- `StatsModal`: `scoreChart` hides the world map and shows scores (0 up) in
  place of the guess distribution. All its texts are passed in, translated.
- `StatsModal`: `extra`, the game's own card in the statistics. `WorldMap`:
  `wonColor`, `otherColor`, `borderColor`. `CountryList`: the list under it.
- `GameConfig.repoUrl` is optional (no GitHub button without it). `scoreChart`'s
  `rowLabel` gets `orMore` for the "11+" bar.
- `HowToPlay`: `children` replace "Examples:" and the guess rows.
- `AnswerCard`: `answer` optional (no flag, no Wikipedia), `headline`,
  `score`, `showScore`. `buildShareText`: `firstLine`, and `guessCount` or
  `maxGuesses` left out drops the tries. `ResultShare`: `lines`, `firstLine`,
  `showTries`, and `measure` optional.
- `useDailyRound` / `useDailyGame`: `atMidnight` (`'reload'` default, or
  `'notify'`). With `'notify'` there is no reload: the round keeps its date, and
  `newDay` and `startNewDay()` let the game offer or start the new day. A game
  that does not set it reloads at midnight, as before.

## The shared map and popup (0.10.0)

- `GameMap` (`src/map/GameMap.tsx`): `paint` must draw the same picture for the
  same view, because its last picture stands in for it while the map moves.
  `over` runs in every frame. Give both a stable identity (`useCallback`): a
  new one draws again. `onTap` may return a function that takes the tap back,
  for when it was the first of a double tap.
- `EndDialog`: `ready` turns true once, when the last reveal is done and the
  round was not already finished (`restoredFinished`).

## The keyboard in the picker (0.12.0)

- `CountryPicker`: `onScreenKeyboard` (default false) uses `OnScreenKeyboard` on
  coarse pointers. Its height is repeated in `--mgk-dock`
  (`src/styles/keyboard.css`): change them together. The
  gallery shows it at `?keyboard`.

## The logo (0.14.0)

- `GameConfig`: `byline` (default none), under the logo in the credits' font,
  which has only their letters. `edition` (default none), the end of `name` that
  is lighter in the logo.
- `Header`: `switcher` (default none, 0.15.0), the button that changes the edition,
  beside the title. `mgk-switcher` makes the whole logo its target.
- `EndDialog`: `next` (default none, 0.16.0), above the other games.

## The About section (0.13.0)

- `GameLayout`: `about` (default none), paragraphs on the game below the first
  screen, with links to the other games. `shot` hides the section.
