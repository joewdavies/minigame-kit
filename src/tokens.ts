/**
 * Durations used by JavaScript, in milliseconds. Their CSS twins are in
 * styles/tokens.css; keep the two in step.
 */
export const durations = {
  /** Blocks filling before a guess row appears. */
  reveal: 1100,
  /** Pause after the blocks before the row shows. */
  revealSettle: 80,
  diceRoll: 700,
  reducedRoll: 180,
  /** Spacing of the names flickering past during a roll. */
  diceTick: 80,
  tooltipDelay: 100,
  /** Messages for screen readers this close together are read as one. */
  announce: 100,
  /** A key held on the on-screen keyboard: the wait, then each repeat. */
  keyRepeatDelay: 450,
  keyRepeat: 60,
  diceToast: 1800,
  countdownTick: 1000,
  clueTransition: 300,
  countUpSeconds: 0.8,
  copied: 1500,
  /** A game's map: to a new home, and a double tap's zoom. */
  mapMove: 600,
  mapZoom: 200,
  /** The confetti, from burst to last piece. The end popup waits for it. */
  celebration: 2200,
};

/**
 * The family's brand colour, from the logos and each manifest's theme colour, as
 * a Mantine scale. Light mode uses shade 8 (#006e5c), dark mode shade 4.
 */
export const brandShades = [
  '#e6f7f4',
  '#ccede8',
  '#99dcd2',
  '#62c8ba',
  '#2bb3a0',
  '#1c9c8a',
  '#0f8a77',
  '#067b68',
  '#006e5c',
  '#005546',
] as const;

/** Colours drawn on a canvas, where CSS variables do not reach. */
export const colours = {
  snowDark: '#ffffffbb',
  snowLight: '#56789a99',
  /** The statistics world map. */
  mapWon: brandShades[8],
  mapOther: '#e0e0e0',
};

/** Sizes that scripts need, in pixels. */
export const sizes = {
  headerButton: 36,
  headerIcon: 22,
  /** "More daily games": its icons, and its tiles' height and least width. */
  gameIcon: 28,
  gameIconSmall: 24,
  gameTile: 44,
  gameTileMin: 130,
  /** The flag beside a country in the recent games. */
  historyFlag: 20,
};
