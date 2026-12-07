export const GameStatus = {
  Won: 'won',
  Lost: 'lost',
  Playing: 'playing',
} as const;

export type GameStatus = (typeof GameStatus)[keyof typeof GameStatus];
