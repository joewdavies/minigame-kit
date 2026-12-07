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
  diceToast: 1800,
  countdownTick: 1000,
  clueTransition: 300,
  countUpSeconds: 0.8,
  copied: 1500,
};

/** Colours drawn on a canvas, where CSS variables do not reach. */
export const colours = {
  snowDark: '#ffffffbb',
  snowLight: '#56789a99',
  /** The statistics world map. */
  mapWon: '#4caf50',
  mapOther: '#e0e0e0',
};
