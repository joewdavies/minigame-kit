import { useEffect, useState } from 'react';
import { useGameConfig } from '../game/config';
import { todayKeyLocal } from '../logic/daily';
import {
  bundledGames,
  GAMES_URL,
  otherGames,
  parseGames,
  type ListedGame,
} from './list';

let request: Promise<ListedGame[]> | undefined;

function loadGames() {
  request ??= fetch(GAMES_URL)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => parseGames(data) ?? bundledGames)
    .catch(() => bundledGames);
  return request;
}

/** The other games and how today stands in each. */
export function useOtherGames() {
  const { id } = useGameConfig();
  const [games, setGames] = useState(bundledGames);
  // Coming back with the back button restores the page as it was: read again.
  const [, setShown] = useState(0);

  useEffect(() => {
    let mounted = true;
    loadGames().then((loaded) => {
      if (mounted) setGames(loaded);
    });
    const onShow = () => setShown((count) => count + 1);
    window.addEventListener('pageshow', onShow);
    return () => {
      mounted = false;
      window.removeEventListener('pageshow', onShow);
    };
  }, []);

  return otherGames(games, id, todayKeyLocal());
}
