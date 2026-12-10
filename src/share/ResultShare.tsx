import { useMemo } from 'react';
import { useGameConfig } from '../game/config';
import { useLanguage } from '../i18n/LanguageProvider';
import { puzzleNumberFor, todayKeyLocal } from '../logic/daily';
import { directionMap, type DirectionKey } from '../logic/geo';
import type { GameResult, HistoryService } from '../logic/history';
import { useUserStats } from '../logic/useUserStats';
import { ShareButton } from './ShareButton';
import {
  attemptLine,
  buildShareText,
  directionLine,
  UNKNOWN_LINE,
} from './shareText';

export type Measure = (
  guess: string,
  game: GameResult,
) => { proximity: number; direction: DirectionKey } | null;

/** The share button for the last finished game. */
export function ResultShare({
  history,
  measure,
  directionOnly = false,
}: {
  history: HistoryService;
  /** How near a stored guess was; the game's own rules. */
  measure: Measure;
  /** Share only the direction of each guess: no proximity squares or percent. */
  directionOnly?: boolean;
}) {
  const { name, url, maxGuesses, firstPuzzle } = useGameConfig();
  const { userStats } = useUserStats(history, maxGuesses);
  const { t } = useLanguage();
  const last = userStats?.lastGame;

  const text = useMemo(() => {
    const attempts = (last?.guesses ?? []).map((guess, i) => {
      const measured = measure(guess, last!);
      if (!measured) return { line: UNKNOWN_LINE, proximity: 0 };
      const proximity = Math.max(0, Math.min(100, measured.proximity));
      const won = last!.result === 'won' && i === last!.guessCount - 1;
      const arrow = directionMap[measured.direction];
      const line = directionOnly
        ? directionLine(arrow, won)
        : attemptLine(proximity, arrow, won);
      return { line, proximity };
    });
    const best = Math.max(0, ...attempts.map((a) => a.proximity));
    const lines = attempts.map((a) => a.line);

    return buildShareText({
      name,
      puzzle: puzzleNumberFor(firstPuzzle, last?.date ?? todayKeyLocal()),
      guessCount: last?.guessCount ?? maxGuesses,
      maxGuesses,
      percent: directionOnly
        ? undefined
        : last?.result === 'won'
          ? 100
          : Math.round(best),
      streakLabel: t('Current Win Streak'),
      streak: userStats?.currentStreak ?? 0,
      lines,
      url,
    });
  }, [
    last,
    userStats,
    t,
    name,
    url,
    maxGuesses,
    firstPuzzle,
    measure,
    directionOnly,
  ]);

  return <ShareButton text={text} />;
}
