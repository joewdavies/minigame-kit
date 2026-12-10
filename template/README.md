# My game

Copied from the minigame kit. Follow the new-game checklist in the kit's
`DESIGN.md`.

```sh
npm install
npm run dev
```

## Icons and manifest

Edit `game.json` (name, tagline, description, id and a
[Tabler icon](https://tabler.io/icons) name such as `IconMountain`), then run
`npm run icons`. It writes the favicons, app icons, `site.webmanifest` and the
social images into `public/`. Set `PW_CHANNEL=chrome` (or `msedge`) to use an
installed browser. Then update the Open Graph tags in `index.html` to match.
