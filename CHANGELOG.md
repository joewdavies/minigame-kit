# Changelog

## 0.16.0

Optional; nothing changes for a game that does not use it.

- `EndDialog`: `next`, what to play next in the same game, above the other games.
- `mgk-switcher` looks like a button: a border, and room for a word.

## 0.15.0

Optional; nothing changes for a game that does not use it.

- `Header`: `switcher`, a button beside the title that opens the choice of
  editions. With the class `mgk-switcher` the whole logo is its target.

## 0.14.0

Optional; nothing changes for a game that does not use it.

- `GameConfig`: `byline`, handwritten under the logo ("by Joseph Davies"). The
  header keeps its height.
- `GameConfig`: `edition`, the end of `name` that the logo shows lighter ("UK" of
  "Hople UK").

## 0.13.0

Optional; nothing changes for a game that does not use it.

- `GameLayout`: `about`, a few paragraphs on what the game is, below the first
  screen, with links to the other games. The game keeps the first screen to
  itself, so the section is never pushed down in view (a layout shift). The
  screenshot helper leaves it out of the pictures.

## 0.12.3

- Fix: `EndDialog` no longer clips a button label on a phone ("Ergebnis
  teilen"). The two buttons stay equal halves while they fit, and else one is
  wider or they stack.
- Hople is in the bundled list of games (from 24 December).

## 0.12.2

- `CountryPicker` with `onScreenKeyboard`: the usual list of suggestions, above
  the input, in place of the row of names. Names that start with the text come
  first, then those with a word that does, then the rest; typos are last.
  Without the option nothing changes.
- `OnScreenKeyboard`: backspace repeats while it is held.

## 0.12.1

- Fix: `GameMap` no longer stays blank after the browser was away for a while.
  Its picture of the map is a new canvas after each return, is drawn again when
  the browser gives the canvas back, and Chrome's `resume` is listened for.

## 0.12.0

Optional; nothing changes for a game that does not use it.

- `CountryPicker`: `onScreenKeyboard` (default `false`). On a touch screen the
  input opens `OnScreenKeyboard`, with vibration, at the bottom of the screen in
  place of the phone's own, and the suggestions are one row above the input.

## 0.11.1

- Optional: `OnScreenKeyboard` takes `haptics` (default `false`): a 10 ms
  vibration on each key press, where the browser can (iOS cannot).
- Fix: `OnScreenKeyboard` is full width (up to 440px) in a column flex layout
  too, where it shrank.

## 0.11.0

Optional; nothing changes for a game that does not use it.

- `OnScreenKeyboard`: a compact keyboard (172px high) in place of the phone's
  own: letters in the language's layout, space, backspace, enter and, with
  `onSystemKeyboard`, a key that asks for the phone's keyboard.

## 0.10.3

- A game no longer shows a blank page where the browser blocks localStorage or
  it is full: it plays on without saving. `setItem` then no longer
  throws: a game that moves saved data must check that the copy is there before
  it removes the original (Trainle's `migrate.ts`).
- History: a damaged entry is left out instead of stopping the game.

## 0.10.2

- `CountryPicker`: the dice is grey (`--mgk-dice`) instead of the game's colour,
  so that Guess is the one main button. This changes Statle and Trainle.

## 0.10.1

- `GameMap`: a layer that is fading in goes on fading while the map moves. It
  stayed as it was until the map stopped, then appeared at once.

## 0.10.0

New for all the games. Nothing changes for a game that does not
use them.

- `GameMap`: a game's own map on a canvas. The game draws it (`paint` for the
  map, `over` for names and pins); the kit does pan, pinch, wheel, double tap,
  buttons, full screen, keys and repainting after a background tab. While the
  map moves, its last picture moves instead of drawing every line again. Its
  colours are the `--mgk-map-*` tokens. With it: `HOME_VIEW`, `toDrawing` and
  `zoomAt`.
- `EndDialog`: one popup when a round ends, with the answer, its flag on a win,
  the score, the other games, "See result" and Share. It waits for the last of
  the confetti.

Also: `HelpAbout` takes `credits`, a handwritten line at its foot, and
`useDailyGame` returns `restoredFinished`, true when the page opened on a
round already finished, so that the popup does not open again.

The bundled list of games, used when `games.json` cannot be read, now has
Crossworld too.

## 0.9.6

Optional, for a map of a game's own in the statistics:

- `StatsModal` takes `extra`, a card between the chart and the recent games,
  mounted only while the dialog is open (and only once a game is recorded).
- `WorldMap` takes `wonColor`, `otherColor` and `borderColor` (any CSS colour,
  variables too).
- `CountryList`: the list under the map, with names in the player's language,
  territories included.

Also:

- `GameConfig.repoUrl` is optional: without it Help & About has no GitHub button.
- With a `scoreChart`, the last bar is labelled "11+" when it holds scores above
  11, and `rowLabel` gets a third argument, `orMore`, to say the same.

The defaults change nothing: Statle, Trainle and Peakle are unchanged.

## 0.9.5

Optional: `GameConfig.languages`, the languages a game offers (default: all
four). With one language, it is always used whatever the browser or a saved
choice says, the language menu is hidden and the page's `lang` follows it.
The default changes nothing: Statle, Trainle and Peakle are unchanged.

## 0.9.4

Optional: `AnswerCard` takes `shareFirst`. The share button then comes before
the card in the markup, so in the Tab and reading order as well as on screen.
The default is `false`: Statle, Trainle and Peakle are unchanged.

## 0.9.3

Optional: `useDailyRound` and `useDailyGame` take `atMidnight: 'notify'`. The
page then does not reload at local midnight. The round in progress keeps its
date (saves, result, history, streak), and the hook returns `newDay` (the new
local day once it has come, also after sleep or a return from the background)
and `startNewDay()` (reloads onto the new day). The default is `'reload'`, as
before: Statle, Trainle and Peakle need no change and behave as they did.

## 0.9.2

A Christmas win gets the same confetti as any other, in place of the drifting
flakes. The `.christmas-celebration` element and its tokens are gone.

## 0.9.1

Fix: a streak is games won in a row. Missed days no longer end it. Streaks are
calculated from saved history, so lost ones come back.

## 0.9.0

Optional additions for games that are not played by guessing a country
(Crossworld). Nothing changes for a game that does not use them: Statle,
Trainle and Peakle can move to this version without a code change.

- `useDailyRound<State>`: the daily round of `useDailyGame` for any state.
  `useDailyGame` is rebuilt on it and behaves as before.
- `GameResult` has an optional `score` and `detail`; `buildRecord` needs no
  country or guesses. A restored backup record without a country is accepted
  only when it has a `score`.
- `StatsModal` takes `scoreChart`: no world map, and a chart of scores in
  place of the guess distribution.
- `HowToPlay` takes `children` in place of the guess examples.
- `AnswerCard` takes `headline`, `score` and `showScore`, and `answer` can be
  left out. `buildShareText` takes `firstLine` and can leave out the tries;
  `ResultShare` takes `lines`, `firstLine` and `showTries`.
