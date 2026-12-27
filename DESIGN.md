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
"@joewdavies/minigame-kit": "github:joewdavies/minigame-kit#v0.3.0"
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

Neutrals, fonts, type scale, spacing, radii and shadows are **Mantine's
defaults**. The kit's theme (`src/theme.ts`) changes only the brand colour and
whatever misses WCAG AA contrast (4.5:1). A game never overrides any of them.

### Brand colour

Teal `#006E5C`, the colour of the logos and of every manifest's `theme_color`. It
is Mantine's `primaryColor` (`brand`, ten shades in `tokens.ts`).

|               | Light                    | Dark                          |
| ------------- | ------------------------ | ----------------------------- |
| Brand         | shade 8, `#006E5C`       | shade 4, `#2BB3A0`            |
| Written on it | white (`--mgk-on-brand`) | near-black (`--mgk-on-brand`) |

- **Use it for** primary buttons, focus rings, links and switches that are on,
  the one pulse on a new clue, and the player's own statistics: countries won on
  the map (shade 8 in both themes, against its light grey) and the guess chart.
- **Never use it for** hints, proximity or results: not for badges or toasts.
  Those are neutral, or say something with their own colour.
- **A right guess is leaf green** (`--mgk-correct-*`, `--mgk-success-fill`),
  kept well away from the teal.

### Other changes to Mantine

| What                          | Mantine's default | Here                     |
| ----------------------------- | ----------------- | ------------------------ |
| Filled colours (light)        | shade 6           | shade 8 (`primaryShade`) |
| Dimmed text                   | gray 6, dark 2    | gray 7, dark 1           |
| Light and subtle text (light) | red 6             | red 9                    |
| White on green                | green 8           | `--mgk-success-fill`     |
| Toast message                 | its own grey      | dimmed                   |

The kit adds these.

| Group     | Tokens (`src/styles/tokens.css`)                                                                                                                                                               |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout    | `--mgk-width` 680px, `--mgk-gap` 8px, `--mgk-page-padding` 12px, `--mgk-header-height` 56px                                                                                                    |
| Rows      | `--mgk-cell-height` 30px, `--mgk-placeholder-height` 32px                                                                                                                                      |
| Radii     | `--mgk-radius-cell`, `-block`, `-row`, `-halo`                                                                                                                                                 |
| Layers    | `--mgk-z-snow` 1, `--mgk-z-celebration` 2                                                                                                                                                      |
| Durations | `--mgk-duration-dice` 700ms, `-pulse` 1.2s, `-row-pop` 420ms, `-emoji` 500ms (after 120ms), `-cell` 180ms, `-festive` 1.8s, `-enter` 400ms                                                     |
| Easings   | `--mgk-ease-pulse`, `--mgk-ease-dice`                                                                                                                                                          |
| Colours   | `--mgk-brand`, `--mgk-on-brand`, `--mgk-pulse-*`, `--mgk-correct-*`, `--mgk-success-fill`, `--mgk-chart-bar`, `--mgk-christmas-*`, `--mgk-flag-shadow`; dark values under the scheme attribute |

`tokens.ts` holds what scripts need: `durations` (proximity reveal 1100ms, dice,
count-up, countdown tick, "Copied" 1500ms, tooltip delay), `brandShades` and
`colours` (snow and the statistics map).

**Theme:** on a first visit the game follows the system's light or dark. Once the
player uses the theme button, their saved choice always wins. In code, ask
`useComputedColorScheme`, never `useMantineColorScheme().colorScheme`, which can
be `auto`.

Do not use CSS `light-dark()`: some minifiers rewrite it wrongly. Put dark values
under `:root[data-mantine-color-scheme='dark']`.

**Accent colour:** one for the whole family, the brand teal. A game's own colours belong to its game area only, in its own `tokens.css`.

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

| Component                              | What it is                                                                                                                               |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `GameProviders`                        | Root: theme, language, Christmas, toasts. Takes `GameConfig`.                                                                            |
| `GameLayout`                           | The one screen: header, prompt (only while `playing`), content, snow; with `about`, a section on the game below the first screen         |
| `Header`                               | Help & About, Stats · logo · Language, Theme. Nothing else.                                                                              |
| `HelpAbout`, `HowToPlay`               | The only explanation, opened by the `?` button                                                                                           |
| `StatsModal`                           | Played, win rate, streaks, world map, distribution, recent games, backup                                                                 |
| `@joewdavies/minigame-kit/world-map`   | The map alone; loaded only when statistics open, so not in the main export                                                               |
| `CountryList`                          | The names under a world map, in the player's language                                                                                    |
| `ClueCard`, `ClueRow`                  | Clues while playing, "Factsheet" afterwards                                                                                              |
| `CountryPicker`                        | Combobox, aliases, typos, dice, `/` to focus, error toasts                                                                               |
| `OnScreenKeyboard`                     | Compact keys (172px high) in place of the phone's; the input has `inputMode="none"` until `onSystemKeyboard` is used; `haptics` vibrates |
| `GuessList`, `GuessRow`                | Guess, distance, direction, proximity; reveal; optional expandable details; `directionOnly` for direction alone                          |
| `useMapCrosshair`, `Crosshair`         | Keyboard and screen-reader pointing on a game's own map                                                                                  |
| `GameMap`                              | A game's own map on a canvas: pan, pinch, double tap, buttons, full screen, keys; `--mgk-map-*` colours                                  |
| `EndDialog`                            | The popup when a round ends, after the confetti: answer, score, the other games, Share                                                   |
| `GameResultSection`, `AnswerCard`      | Celebration; one result card (flag, result, score, answer as headline, optional `detail`, Wikipedia), Share, countdown                   |
| `ResultShare`, `ShareButton`           | Share sheet on phones, else clipboard, else a copy dialog                                                                                |
| `useDailyGame`                         | Saving, resuming, recording, toasts, scrolling and midnight (reload, or `atMidnight: 'notify'`)                                          |
| `useDailyRound`                        | The same for any state (not only guesses): `useDailyGame` is built on it                                                                 |
| `createHistoryService`, `useUserStats` | History, streaks and statistics                                                                                                          |

Helpers: `todayKeyLocal`, `daysSince`, `msUntilLocalReset`, `seeded`,
`getCompassDirection`, `formatDistanceKm`, `buildShareText`, `countries`,
`getCountryName`, `getFlagURL`, `useLanguage`, `useChristmas`.

**Icons:** `@tabler/icons-react`. Header icons are `sizes.headerIcon` (22), `stroke={1.5}`,
inside `ActionIcon size={sizes.headerButton}` (36) `variant="default"`; clue icons use `size={20}`. Directions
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
  home bar and above the on-screen keyboard. While the kit's own keyboard is open
  they show between the input and the keys, or at the top where that does not fit.
- **Anything only seen must also be heard:** use `announce()`. The kit announces
  each guess when its reveal ends (name, distance, direction, proximity) and a
  win.

## Screens and flows

Every game has these, in this form.

- **Load:** header, "Guess today's country!", clue card, picker, six empty rows.
  Nothing opens by itself.
- **Play:** a guess shows the reveal blocks, then its row; the clue card gains a
  clue and its `n / 6` badge moves on. Bad input gives a red toast. On touch
  screens the keyboard closes after a valid guess.
- **Typing on a touch screen:** with `CountryPicker`'s `onScreenKeyboard`, the
  kit's keyboard opens at the bottom of the screen, over the page. If the
  keys would cover the input, the page scrolls to put it just above them. The
  usual list of suggestions opens above the input, over the clues, and moves
  nothing; names that start with the text come first. Backspace repeats while it
  is held. A key opens the phone's own keyboard for other scripts. Computers are
  unchanged.
- **Game over:** after the last reveal (and, on a loss, a toast), the page goes
  to its top, with no prompt:
  1. one compact result card: small flag (if won) beside a small "You won!" or
     "Game over" and the score (`3/6`), the answer as the headline, an optional
     detail line and a small Wikipedia link;
  2. a full-width Share button;
  3. the countdown to the next puzzle;
  4. the game's reveal, as wide as the page, then the factsheet;
  5. "More daily games" (below), then the guesses.
- **Stats:** from the header only, titled "Statistics", with played, win rate and
  both streaks in one row, also on a small phone.
- **Share:** the button on the result; "Copied" feedback or a copy dialog.
- **How to play:** inside Help & About: rules, three example rows, credits,
  "More games", "Buy Me A Coffee", GitHub. In December and early January, the decorations
  switch.

| Help                                                              | Statistics (dark)                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Help](tests/visual/__screenshots__/win32/iphone/light-help.png) | ![Stats](tests/visual/__screenshots__/win32/iphone/dark-stats.png) |

## The family's games

Games point to each other in two places only: **after a game ends** and in Help &
About. Never in the header or during play. Both leave out the current game.
`HelpAbout` already includes its list; a game places `MoreDailyGames` itself,
after the factsheet, once the result is revealed.

- **"More daily games"**, after the factsheet: side-by-side tiles with an icon
  and name, each a link that opens the game in the same tab. A tile reads
  today's saved progress (the games share one origin) and shows a tick, with no
  score, once the game is done; screen readers also hear "Play", "Continue" or
  "Done". Games not yet played come first.
- **"More games"** in Help & About: names and taglines, with no state.

The list is [`games.json`](https://joewdavies.github.io/games.json), in the
joewdavies.github.io repository. If it cannot be read, the kit shows the copy in
`src/games/list.ts`: keep the two in step.

```json
{
  "games": [
    {
      "id": "trainle",
      "name": "Trainle",
      "tagline": { "en": "Guess the country from its railways.", "es": "…" },
      "url": "/trainle/",
      "icon": "/images/minigames/trainle.png",
      "storageKey": "trainle",
      "launchDate": "2026-12-07",
      "maxGuesses": 6
    }
  ]
}
```

| Field        | Meaning                                                            |
| ------------ | ------------------------------------------------------------------ |
| `id`         | The game's `GameConfig.id`, used to leave it out of its own list   |
| `name`       | As shown                                                           |
| `tagline`    | One short sentence by language; `en` is required                   |
| `url`        | A path on the site, or an `https://` address                       |
| `icon`       | 112px square, white line art on transparency                       |
| `storageKey` | The prefix of its [storage keys](#storage-keys)                    |
| `launchDate` | `YYYY-MM-DD`; hidden before it. Use `2099-01-01` until it is live. |
| `maxGuesses` | For the result of a finished game                                  |

An entry missing a field is left out.

## Using the screen well

**The rule:** on a 360×640 screen,

- **during play** the current clues and the guess input are visible without
  scrolling;
- **at game over** the result and the Share button are visible without scrolling.

How:

- The header is `--mgk-header-height` (56px): 36px icon buttons, a 22px logo,
  and under it, still within the 56px, the optional `byline`.
- At most one line between header and game, and only during play. No taglines or
  greetings: the countdown says when the next puzzle comes, and at Christmas the
  hat and snow carry the season.
- Buttons and cards use the full width, not narrow centred blocks.
- Vertical gaps are `--mgk-gap`; page edges `--mgk-page-padding`.
- Respect safe areas: `index.html` has `viewport-fit=cover`, and the kit pads the
  page and the toasts.
- A game area that grows (a map, many clues) is sized from the screen's height,
  so the input stays on screen.

Every game tests the rule with `SMALL_PHONE` and `expectWithoutScrolling` from
`@joewdavies/minigame-kit/playwright`, with its fullest set of clues and in its
longest language.

## Share text

Built by `buildShareText`; do not write your own.

```
Statle #400 3/6 (100%)
🔥 Current Win Streak: 4
🟩🟩🟩🟩⬜⬆️
🟩🟩🟩🟩🟩↗️
🟩🟩🟩🟩🟩🎉

https://joewdavies.github.io/statle
```

`#400` is the puzzle's number: `GameConfig.firstPuzzle` is the day of #1 (Statle:
3 November 2025; Trainle: 7 December 2026). Never move it. Each square is 20 % of
proximity; the arrow points to the answer. A loss shows `6/6`. Never name the
answer.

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

Statistic labels are one short word or two: each stays on one line on a 360px
phone, in all four languages.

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
- [ ] An axe check (WCAG 2.1 AA) passes with no rule switched off, in light and
      dark. It cannot judge text over a gradient or picture: check that by hand.

## Borders

Every game draws Natural Earth's German point of view
(`ne_10m_admin_0_countries_deu`, public domain): Crimea in Ukraine, Cyprus
whole, Western Sahara apart from Morocco, Kosovo and Taiwan present. Country
codes are ISO 3166-1 alpha-2, with `EL` for Greece. The statistics world map and
Statle's globe share `src/stats/world-topo.json`, built by
`npm run build:world-topo`. GISCO is not used: it has no Kosovo or Taiwan, its
disputed areas are separate features (K2 falls outside Pakistan), and its terms
are non-commercial.

## New-game checklist

A game **may** customise:

- its game area (what sits in the clue card, and the reveal on the result);
- its clues and factsheet rows;
- its rules text, credits and data;
- its name, logo and icons (black line art; white on the shared green);
- colours inside its own game area.

It **must not** change: header, buttons, picker, guess rows, modals, toasts,
statistics, game-over layout, the other games' list, share text, storage keys, fonts, spacing, accent
colour, animations or shared words.

To start:

- [ ] Copy [`template/`](template) into a new repository.
- [ ] Set `id`, `name`, `firstPuzzle`, `url`, `repoUrl` and the logos in
      `src/game.ts`.
- [ ] Replace the game area and the way the daily answer is chosen.
- [ ] Keep the 360×640 test passing with the real game area.
- [ ] Add the game's words in four languages.
- [ ] Edit `game.json` and run `npm run icons` for the icons, manifest and social
      images. Update `index.html` (title, description, Open Graph, JSON-LD).
- [ ] Fix a test day, then record screenshots with `npm run test:visual --
--update-snapshots`.
- [ ] Turn on GitHub Pages with "GitHub Actions" as its source.
- [ ] Once it is live, add it to `games.json` (and `src/games/list.ts`).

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
