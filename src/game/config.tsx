import { createContext, useContext } from 'react';

/** Everything the shared interface needs to know about one game. */
export type GameConfig = {
  /** Lower case; prefixes every storage key. */
  id: string;
  /** "Statle" */
  name: string;
  maxGuesses: number;
  /** The day of puzzle #1, "YYYY-MM-DD". Never move it. */
  firstPuzzle: string;
  /** Where it is published, as it appears in share text. */
  url: string;
  repoUrl: string;
  /** Header icons, 28px high, for light and dark. */
  logo: {
    light: string;
    dark: string;
    /** Defaults to the kit's own picture. */
    santaHat?: string;
  };
};

export const GameConfigContext = createContext<GameConfig | undefined>(
  undefined,
);

export function useGameConfig() {
  const config = useContext(GameConfigContext);
  if (!config) throw new Error('useGameConfig needs a GameConfigContext');
  return config;
}
