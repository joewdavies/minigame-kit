<div align="center">

# Minigame kit

**The shared interface and game logic for a family of daily geography games.**

Build the puzzle. The kit does the rest.

[![CI](https://github.com/joewdavies/minigame-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/joewdavies/minigame-kit/actions/workflows/ci.yml)
[![Latest tag](https://img.shields.io/github/v/tag/joewdavies/minigame-kit?label=version&color=006e5c)](https://github.com/joewdavies/minigame-kit/tags)
[![Licence: Apache 2.0](https://img.shields.io/badge/licence-Apache_2.0-blue)](LICENSE)

</div>

## Games built with it

<table>
  <tr>
    <td align="center" valign="top" width="50%">
      <a href="https://joewdavies.github.io/statle/">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/joewdavies/statle/main/docs/playing-dark.png" />
          <img src="https://raw.githubusercontent.com/joewdavies/statle/main/docs/playing-light.png" alt="Statle being played" width="260" />
        </picture>
      </a>
      <br /><b><a href="https://joewdavies.github.io/statle/">Statle</a></b>
      <br />Guess the country from its statistics.
      <br /><sub><a href="https://github.com/joewdavies/statle">Source code</a></sub>
    </td>
    <td align="center" valign="top" width="50%">
      <a href="https://joewdavies.github.io/trainle/">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/joewdavies/trainle/main/docs/playing-dark.png" />
          <img src="https://raw.githubusercontent.com/joewdavies/trainle/main/docs/playing-light.png" alt="Trainle being played" width="260" />
        </picture>
      </a>
      <br /><b><a href="https://joewdavies.github.io/trainle/">Trainle</a></b>
      <br />Guess the country from its railways.
      <br /><sub><a href="https://github.com/joewdavies/trainle">Source code</a></sub>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="50%">
      <a href="https://joewdavies.github.io/peakle/">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/joewdavies/peakle/main/docs/playing-dark.png" />
          <img src="https://raw.githubusercontent.com/joewdavies/peakle/main/docs/playing-light.png" alt="Peakle being played" width="260" />
        </picture>
      </a>
      <br /><b><a href="https://joewdavies.github.io/peakle/">Peakle</a></b>
      <br />Find the country's highest point.
      <br /><sub><a href="https://github.com/joewdavies/peakle">Source code</a></sub>
    </td>
    <td align="center" valign="top" width="50%">
      <a href="https://joewdavies.github.io/crossworld/">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/joewdavies/minigame-kit/main/docs/crossworld-dark.png" />
          <img src="https://raw.githubusercontent.com/joewdavies/minigame-kit/main/docs/crossworld-light.png" alt="Crossworld being played" width="260" />
        </picture>
      </a>
      <br /><b><a href="https://joewdavies.github.io/crossworld/">Crossworld</a></b>
      <br />Solve a crossword of places on the map.
    </td>
  </tr>
</table>

## What you get

| Part              | What it covers                                                                 |
| ----------------- | ------------------------------------------------------------------------------ |
| **Daily game**    | One puzzle a day, with guesses or a score, and progress that survives a reload |
| **Guessing**      | Country picker, guess rows with distance, direction and proximity              |
| **Results**       | Answer card, share text, and the other daily games, ticked once played         |
| **Statistics**    | History, streaks, a score chart and a world map, all kept in the browser       |
| **Look**          | Header, help, light and dark mode, design tokens, Christmas decorations        |
| **Languages**     | English, Spanish, French and German; a game can offer fewer                    |
| **Accessibility** | Screen-reader announcements, keyboard map pointing, reduced motion             |
| **Checks**        | `minigame-check` for stray colours and durations, and Playwright helpers       |

## Use it

The kit is not on npm. Install a tagged release from this repository, and always
name a tag, never a branch:

```sh
npm install github:joewdavies/minigame-kit#vX.Y.Z
```

Import the interface from `@joewdavies/minigame-kit`, its styles from
`@joewdavies/minigame-kit/styles.css`, and the world map from
`@joewdavies/minigame-kit/world-map`, which is kept out of a game's first
download.

To start a new game, copy [`template/`](template) and follow the
[new-game checklist](DESIGN.md#new-game-checklist).

## Work on the kit

```sh
npm ci
npm run gallery      # every component on one page
npm test             # unit tests
npm run lint && npm run typecheck && npm run check:tokens
npm run test:visual  # screenshot comparisons (PW_CHANNEL=msedge works too)
```

| Read                         | For                                                |
| ---------------------------- | -------------------------------------------------- |
| [DESIGN.md](DESIGN.md)       | The standard every game follows                    |
| [AGENTS.md](AGENTS.md)       | Rules for changing the kit without breaking a game |
| [CHANGELOG.md](CHANGELOG.md) | What each version adds                             |

Every map in the family uses the same borders: see "Borders" in
[DESIGN.md](DESIGN.md).

## Licence

[Apache License 2.0](LICENSE).
