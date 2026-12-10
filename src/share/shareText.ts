/** Statle's share format. Emoji are allowed here. */
const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** Five squares, one per 20% of proximity. */
export function proximityBar(proximity: number): string {
  const greens = Math.round(clamp(proximity) / 20);
  return '🟩'.repeat(greens) + '⬜'.repeat(5 - greens);
}

/** A guess line: the winning one is all green, others point at the answer. */
export function attemptLine(
  proximity: number,
  arrow: string | undefined,
  won: boolean,
): string {
  return won ? '🟩🟩🟩🟩🟩🎉' : proximityBar(proximity) + (arrow ?? '🧭');
}

/** For a game that shows only directions: the winning line, or the arrow. */
export const directionLine = (arrow: string | undefined, won: boolean) =>
  won ? '🎯🎉' : (arrow ?? '🧭');

export type ShareTextInput = {
  /** Game name. */
  name: string;
  /** Which puzzle; a number reads the same in every language. */
  puzzle: number;
  guessCount: number;
  maxGuesses: number;
  /** Best proximity; 100 if won. Left out of the text if undefined. */
  percent?: number;
  streakLabel: string;
  streak: number;
  lines: string[];
  url: string;
};

export function buildShareText(input: ShareTextInput): string {
  const tries = `${Math.max(1, input.guessCount)}/${input.maxGuesses}`;
  return [
    `${input.name} #${input.puzzle} ${tries}` +
      (input.percent === undefined ? '' : ` (${input.percent}%)`),
    `🔥 ${input.streakLabel}: ${input.streak}`,
    ...input.lines,
    '',
    input.url,
  ].join('\n');
}

/** The line for a guess that can no longer be measured. */
export const UNKNOWN_LINE = '⬜⬜⬜⬜⬜';
