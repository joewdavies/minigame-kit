# Minigame kit

The shared interface and game logic of the daily minigames on
[joewdavies.github.io](https://joewdavies.github.io/):
[Statle](https://joewdavies.github.io/statle/) and
[Trainle](https://joewdavies.github.io/trainle/).

- [`DESIGN.md`](DESIGN.md): the standard every game follows, and the new-game
  checklist.
- [`template/`](template): a minimal game to copy.

```sh
npm ci
npm run gallery      # every component on one page
npm test             # unit tests
npm run lint && npm run typecheck && npm run check:tokens
npm run test:visual  # screenshot comparisons (PW_CHANNEL=msedge works too)
```

Apache License 2.0.
