import type { Language } from '../i18n/types';
import { createContext, useContext } from 'react';

/** Everything the shared interface needs to know about one game. */
export type GameConfig = {
  /** Lower case; prefixes every storage key. */
  id: string;
  /** "Statle" */
  name: string;
  /** The end of `name` that the logo shows lighter: "UK" of "Hople UK". */
  edition?: string;
  /**
   * Handwritten under the logo: "by Joseph Davies". The font has only the
   * letters of the credits (layout.css).
   */
  byline?: string;
  maxGuesses: number;
  /** The day of puzzle #1, "YYYY-MM-DD". Never move it. */
  firstPuzzle: string;
  /** Where it is published, as it appears in share text. */
  url: string;
  /** The source code, linked from Help & About. Left out: no GitHub button. */
  repoUrl?: string;
  /**
   * The languages the game offers. Default: all four. With one, that language
   * is always used (whatever the browser or an earlier choice says), the
   * language menu is hidden, and the page's `lang` follows it.
   */
  languages?: readonly Language[];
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
