// The family's games, and how far today's puzzle of each has got. They share one
// origin, so each can read what the others have saved.
import crossworldIcon from '../assets/games/crossworld.png';
import hopleIcon from '../assets/games/hople.png';
import peakleIcon from '../assets/games/peakle.png';
import statleIcon from '../assets/games/statle.png';
import trainleIcon from '../assets/games/trainle.png';
import type { Language } from '../i18n/types';
import { finishedKeyFor, stateKeyFor } from '../logic/daily';

/** One entry of games.json (see DESIGN.md). */
export type ListedGame = {
  id: string;
  name: string;
  tagline: { en: string } & Partial<Record<Language, string>>;
  url: string;
  icon: string;
  /** The prefix of the game's storage keys. */
  storageKey: string;
  /** "YYYY-MM-DD". Not shown before this day. */
  launchDate: string;
  maxGuesses: number;
};

export const GAMES_URL = '/games.json';

/** Used when games.json cannot be read. Keep it in step with that file. */
export const bundledGames: ListedGame[] = [
  {
    id: 'statle',
    name: 'Statle',
    tagline: {
      en: 'Guess the country from its statistics.',
      es: 'Adivina el país por sus estadísticas.',
      fr: 'Devinez le pays grâce à ses statistiques.',
      de: 'Errate das Land anhand seiner Statistiken.',
    },
    url: '/statle/',
    icon: statleIcon,
    storageKey: 'statle',
    launchDate: '2025-11-03',
    maxGuesses: 6,
  },
  {
    id: 'trainle',
    name: 'Trainle',
    tagline: {
      en: 'Guess the country from its railways.',
      es: 'Adivina el país por sus ferrocarriles.',
      fr: 'Devinez le pays grâce à ses voies ferrées.',
      de: 'Errate das Land anhand seiner Bahnstrecken.',
    },
    url: '/trainle/',
    icon: trainleIcon,
    storageKey: 'trainle',
    launchDate: '2026-12-07',
    maxGuesses: 6,
  },
  {
    id: 'peakle',
    name: 'Peakle',
    tagline: {
      en: "Find the country's highest point.",
      es: 'Encuentra el punto más alto del país.',
      fr: 'Trouvez le point culminant du pays.',
      de: 'Finde den höchsten Punkt des Landes.',
    },
    url: '/peakle/',
    icon: peakleIcon,
    storageKey: 'peakle',
    launchDate: '2026-12-10',
    maxGuesses: 6,
  },
  {
    id: 'crossworld',
    name: 'Crossworld',
    tagline: {
      en: 'Solve a crossword of places on the map.',
      es: 'Resuelve un crucigrama de lugares en el mapa.',
      fr: 'Résolvez des mots croisés de lieux sur la carte.',
      de: 'Löse ein Kreuzworträtsel aus Orten auf der Karte.',
    },
    url: '/crossworld/',
    icon: crossworldIcon,
    storageKey: 'crossworld',
    launchDate: '2026-12-20',
    maxGuesses: 6,
  },
  {
    id: 'hople',
    name: 'Hople',
    tagline: {
      en: 'Hop from city to city to reach the destination.',
      es: 'Salta de ciudad en ciudad hasta el destino.',
      fr: "Sautez de ville en ville jusqu'à la destination.",
      de: 'Hüpfe von Stadt zu Stadt bis zum Ziel.',
    },
    url: '/hople/',
    icon: hopleIcon,
    storageKey: 'hople',
    launchDate: '2026-12-24',
    maxGuesses: 6,
  },
];

// A path on this site or a web address: never `javascript:` and the like.
const isAddress = (value: unknown): value is string =>
  typeof value === 'string' && /^(\/(?!\/)|https:\/\/)/.test(value);

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

function isListedGame(value: unknown): value is ListedGame {
  if (typeof value !== 'object' || value === null) return false;
  const game = value as Record<string, unknown>;
  return (
    isText(game.id) &&
    isText(game.name) &&
    isText((game.tagline as { en?: unknown } | undefined)?.en) &&
    isAddress(game.url) &&
    isAddress(game.icon) &&
    isText(game.storageKey) &&
    isText(game.launchDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(game.launchDate) &&
    Number.isInteger(game.maxGuesses)
  );
}

/** The games of a games.json, leaving out broken entries; null if there are none. */
export function parseGames(data: unknown): ListedGame[] | null {
  const games = (data as { games?: unknown } | null)?.games;
  if (!Array.isArray(games)) return null;
  const valid = games.filter(isListedGame);
  return valid.length ? valid : null;
}

export type Progress =
  | { state: 'new' }
  | { state: 'started' }
  | { state: 'done'; won: boolean; guessCount: number };

export function progressFor(
  game: ListedGame,
  day: string,
  storage: Pick<Storage, 'getItem'> = localStorage,
): Progress {
  let guessCount = 0;
  let finished: string | null = null;
  try {
    finished = storage.getItem(finishedKeyFor(game.storageKey, day));
    const saved = storage.getItem(stateKeyFor(game.storageKey, day));
    const count = saved ? JSON.parse(saved)?.guessCount : 0;
    if (Number.isInteger(count)) guessCount = count;
  } catch {
    // Blocked or damaged storage: show what could be read.
  }
  if (finished === 'won' || finished === 'lost') {
    return { state: 'done', won: finished === 'won', guessCount };
  }
  return { state: guessCount > 0 ? 'started' : 'new' };
}

const order = { new: 0, started: 1, done: 2 };

/** The other games already launched, those not yet played first. */
export function otherGames(
  games: ListedGame[],
  current: string,
  day: string,
  storage?: Pick<Storage, 'getItem'>,
) {
  return games
    .filter((game) => game.id !== current && game.launchDate <= day)
    .map((game) => ({ game, progress: progressFor(game, day, storage) }))
    .sort((a, b) => order[a.progress.state] - order[b.progress.state]);
}
