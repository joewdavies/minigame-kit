# The minigame standard

The single reference for every daily minigame on joewdavies.github.io.

## Principles

1. **Statle is the reference.** Where a game differs from Statle, the game is
   wrong. Ideas for changing Statle's design are proposals, decided first and
   then made here, so every game gets them.
2. **One stack:** React 18, Mantine 7, Tabler icons, TypeScript, Vite.
3. **Tokens only.** No colour or duration is written outside `tokens.css` and
   `tokens.ts`.
4. **Kit components only** for anything two games would share.
5. **No per-game reinvention.** A missing component is added to the kit.

`minigame-check` enforces 3 and the no-emoji rule; screenshot tests guard the
rest.

## Install

The kit is not published to any registry. Each game installs one tagged release
from this public repository:

```json
"@joewdavies/minigame-kit": "github:joewdavies/minigame-kit#v0.1.2"
```

Always name a tag, never a branch. The lockfile also records the commit. Do not
add a `build`, `prepare` or `install` script to the kit: npm would then install
all its development tools into every game.

The kit ships TypeScript source, so a game needs this in `vite.config.ts`:

```ts
resolve: { dedupe: ['react', 'react-dom', '@mantine/core'] },
test: { server: { deps: { inline: [/minigame-kit/, /react-confetti-explosion/, /react-snowfall/] } } },
```

## Tokens

Neutrals, the blue accent, fonts, type scale, spacing, radii and shadows are
**Mantine's defaults**, never overridden. The kit adds these.

| Group     | Tokens (`src/styles/tokens.css`)                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout    | `--mgk-width` 680px, `--mgk-gap` 10px                                                                                                             |
| Rows      | `--mgk-cell-height` 30px, `--mgk-placeholder-height` 32px                                                                                         |
| Radii     | `--mgk-radius-cell`, `-block`, `-row`, `-halo`                                                                                                    |
| Layers    | `--mgk-z-snow` 1, `--mgk-z-celebration` 2                                                                                                         |
| Durations | `--mgk-duration-dice` 700ms, `-pulse` 1.2s, `-row-pop` 420ms, `-emoji` 500ms (after 120ms), `-cell` 180ms, `-festive` 1.8s, `-enter` 400ms        |
| Easings   | `--mgk-ease-pulse`, `--mgk-ease-dice`                                                                                                             |
| Colours   | `--mgk-pulse-*` (a new clue), `--mgk-correct-*` (a right guess), `--mgk-christmas-*`, `--mgk-flag-shadow`; dark values under the scheme attribute |

`tokens.ts` holds what scripts need: `durations` (proximity reveal 1100ms, dice,
count-up, "Copied" 1500ms, tooltip delay) and `colours` (snow and the statistics
map).

Do not use CSS `light-dark()`: some minifiers rewrite it wrongly. Put dark values
under `:root[data-mantine-color-scheme='dark']`.

**Accent colour:** the tokens do not allow one. Every game uses Mantine's blue.
A game's own colours belong to its game area only, in its own `tokens.css`.

## Animations

| Name                      | Use                                                 |
| ------------------------- | --------------------------------------------------- |
| `.new-clue`, `.new-guess` | One pulse on something newly revealed               |
| `.mgk-enter`              | A clue row sliding in (`ClueRow` has it)            |
| `ProximityRevealBar`      | Ten blocks filling before a guess row appears       |
| `.correct-row`            | Halo, pop and bouncing party glyph                  |
| `.dice-wrapper.rolling`   | The dice                                            |
| Confetti / flakes         | A win (flakes at Christmas), in `GameResultSection` |
| Count-up                  | Statistics figures                                  |
| Modal and toast motion    | Mantine's defaults                                  |

## Components

| Component                              | What it is                                                                    |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| `GameProviders`                        | Root: theme, language, Christmas, toasts. Takes `GameConfig`.                 |
| `GameLayout`                           | The one screen: header, prompt, "New puzzle at local midnight", content, snow |
| `Header`                               | Help & About, Stats · logo · Language, Theme. Nothing else.                   |
| `HelpAbout`, `HowToPlay`               | The only explanation, opened by the `?` button                                |
| `StatsModal`                           | Played, win rate, streaks, world map, distribution, recent games, backup      |
| `ClueCard`, `ClueRow`                  | Clues while playing, "Factsheet" afterwards                                   |
| `CountryPicker`                        | Autocomplete, aliases, typos, dice, `/` to focus, error toasts                |
| `GuessList`, `GuessRow`                | Guess, distance, direction, proximity; reveal; optional expandable details    |
| `GameResultSection`, `AnswerCard`      | Heading, celebration, flag, answer, Wikipedia, share                          |
| `ResultShare`, `ShareButton`           | Share sheet on phones, else clipboard, else a copy dialog                     |
| `useDailyGame`                         | Saving, resuming, recording, toasts, scrolling and midnight                   |
| `createHistoryService`, `useUserStats` | History, streaks and statistics                                               |

Helpers: `todayKeyLocal`, `daysSince`, `msUntilLocalReset`, `seeded`,
`getCompassDirection`, `formatDistanceKm`, `buildShareText`, `countries`,
`getCountryName`, `getFlagURL`, `useLanguage`, `useChristmas`.

**Icons:** `@tabler/icons-react`. Header icons use `stroke={1.5}` inside
`ActionIcon size="lg" variant="default"`; clue icons use `size={20}`. Directions
are Tabler arrows (`DirectionArrow`, with a spoken name). Emoji only come from
`glyphs` (the party on a right guess, statistics results) and the share text.

![Components](tests/visual/__screenshots__/win32/iphone/light-components.png)

## Toasts and announcements

- **Toasts are for things that went wrong or happened out of sight:** an invalid
  guess, a copied result, the dice, a lost game, a failed backup.
- **Winning has no toast.** The row's reveal and then the game-over screen are
  the feedback.
- **Always at the bottom centre** (`GameProviders` sets it; never pass
  `position`), clear of the header and game area. They stay above the phone's
  home bar and above the on-screen keyboard.
- **Anything only seen must also be heard:** use `announce()`. The kit announces
  a win.

## Screens and flows

Every game has these, in this form.

- **Load:** header, "Guess today's country!", "New puzzle at local midnight",
  clue card, picker, six empty rows. Nothing opens by itself.
- **Play:** a guess shows the reveal blocks, then its row; the clue card gains a
  clue and its `n / 6` badge moves on. Bad input gives a red toast. On touch
  screens the keyboard closes after a valid guess.
- **Game over:** after the last reveal (and, on a loss, a toast), above
  everything else:
  heading, celebration, flag (if won), answer badge, Wikipedia, Share, the
  game's reveal. The factsheet follows, then the guesses. No countdown.
- **Stats:** from the header only.
- **Share:** the button on the result; "Copied" feedback or a copy dialog.
- **How to play:** inside Help & About: rules, three example rows, credits,
  "Buy Me A Coffee", GitHub. In December and early January, the decorations
  switch.

| Help                                                              | Statistics (dark)                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Help](tests/visual/__screenshots__/win32/iphone/light-help.png) | ![Stats](tests/visual/__screenshots__/win32/iphone/dark-stats.png) |

## Share text

Built by `buildShareText`; do not write your own.

```
Statle (07/12/2026) 3/6 (100%)
🔥 Current Win Streak: 4
🟩🟩🟩🟩⬜⬆️
🟩🟩🟩🟩🟩↗️
🟩🟩🟩🟩🟩🎉

https://joewdavies.github.io/statle
```

Each square is 20 % of proximity; the arrow points to the answer. A loss shows
`6/6`. Never name the answer.

## Storage keys

All games share one origin, so every key starts with the game's id.

| Key                          | Content                                         |
| ---------------------------- | ----------------------------------------------- |
| `<id>History.v1`             | `{ v: 1, items: GameResult[] }`                 |
| `<id>:daily:<date>:state`    | `{ guesses: string[], guessCount, gameStatus }` |
| `<id>:daily:<date>:finished` | `"won"` or `"lost"`                             |
| `<id>-lang`                  | `en`, `es`, `fr` or `de`                        |
| `<id>:christmas-decorations` | `"true"` or `"false"`                           |
| `mantine-color-scheme-value` | Mantine's; one theme for all games              |

Never rename a key without migrating it.

## Words

Keys are the English sentence: `t("Guess today's country!")`. The kit has the
shared ones in English, Spanish, French and German; a game adds only its own, in
all four. Short, plain, friendly; sentence case.

## Accessibility and motion

- [ ] Every icon button has a translated `aria-label` and a tooltip.
- [ ] The whole game works by keyboard; `/` reaches the picker.
- [ ] Anything drawn (canvas, SVG) has a text label that says what it shows.
- [ ] A win is announced; anything shown only by an animation or a picture is
      also said with `announce()`.
- [ ] `<html lang>` follows the language.
- [ ] Reduced motion: no confetti, snow, flicker or count-up, and the game's own
      animations stop too.
- [ ] No sideways scrolling at 320px.
- [ ] An axe check passes, apart from the rules Statle itself misses (colour
      contrast, scrollable suggestion list).

## New-game checklist

A game **may** customise:

- its game area (what sits in the clue card, and the reveal on the result);
- its clues and factsheet rows;
- its rules text, credits and data;
- its name, logo and icons (black line art; white on the shared green);
- colours inside its own game area.

It **must not** change: header, buttons, picker, guess rows, modals, toasts,
statistics, game-over layout, share text, storage keys, fonts, spacing, accent
colour, animations or shared words.

To start:

- [ ] Copy [`template/`](template) into a new repository.
- [ ] Set `id`, `name`, `url`, `repoUrl` and the logos in `src/game.ts`.
- [ ] Replace the game area and the way the daily answer is chosen.
- [ ] Add the game's words in four languages.
- [ ] Update `index.html` (title, description, Open Graph, JSON-LD) and icons.
- [ ] Fix a test day, then record screenshots with `npm run test:visual --
--update-snapshots`.
- [ ] Turn on GitHub Pages with "GitHub Actions" as its source.

## Checks every game runs

- `minigame-check src` — no emoji in UI source, no colours or durations outside
  the tokens. Excuse a line with an `emoji-ok` or `token-ok` comment saying why,
  or list a file in `minigame-check.json`.
- Screenshot tests with `visualConfig`, `prepare`, `settle` and `shot` from
  `@joewdavies/minigame-kit/playwright`: iPhone 13, Pixel 7 and desktop, light
  and dark, pixel for pixel. Baselines are per operating system.

## Changing the kit

1. Change it here and run `npm run check:tokens`, `npm test` and
   `npm run test:visual`.
2. Bump the version, push a matching `v` tag and make a GitHub release from it.
   Never move a tag.
3. Move each game to the new tag and check its screenshots. A difference is
   either intended, and re-recorded, or a bug.
