import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GameResult, HistoryService } from './history';

export function useUserStats(service: HistoryService, maxGuesses: number) {
  const [history, setHistory] = useState<GameResult[]>(() => service.getAll());
  const updated = `${service.game}:stats-updated`;

  // keep in sync across tabs and local events
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key.includes(`${service.game}History`)) {
        setHistory(service.getAll());
      }
    };
    const onLocal = () => setHistory(service.getAll());

    window.addEventListener('storage', onStorage);
    window.addEventListener(updated, onLocal);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(updated, onLocal);
    };
  }, [service, updated]);

  // history is not read directly, but a change signals that stored stats changed
  const userStats = useMemo(
    () => service.getUserStats(maxGuesses),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history, maxGuesses],
  );

  const refresh = useCallback(() => setHistory(service.getAll()), [service]);
  const notify = useCallback(() => {
    refresh();
    window.dispatchEvent(new Event(updated));
  }, [refresh, updated]);

  const upsert = useCallback(
    (game: GameResult) => {
      service.upsert(game);
      notify();
    },
    [service, notify],
  );

  const clear = useCallback(() => {
    service.clear();
    notify();
  }, [service, notify]);

  const replaceHistory = useCallback(
    (games: GameResult[]) => {
      service.replaceHistory(games);
      notify();
    },
    [service, notify],
  );

  return { history, userStats, upsert, clear, replaceHistory, refresh };
}
