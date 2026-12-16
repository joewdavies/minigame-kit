# Changelog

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
