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
  lines: prebuilt,
  firstLine,
  showTries = true,
}: {
  history: HistoryService;
  /**
   * How near a stored guess was; the game's own rules. Not needed with
   * `lines`.
   */
  measure?: Measure;
  /** Share only the direction of each guess: no proximity squares or percent. */
  directionOnly?: boolean;
  /**
   * Lines the game built itself (a grid of squares), in place of one line per
   * guess.
   */
  lines?: string[];
  /** The whole first line, in place of "Name #12 2/6 (100%)". */
  firstLine?: string;
  /** False leaves the "2/6" out of the first line. Default true. */
  showTries?: boolean;
}) {
  const { name, url, maxGuesses, firstPuzzle } = useGameConfig();
  const { userStats } = useUserStats(history, maxGuesses);
  const { t } = useLanguage();
  const last = userStats?.lastGame;

  const text = useMemo(() => {
    const attempts = (prebuilt || !measure ? [] : (last?.guesses ?? [])).map(
      (guess, i) => {
        const measured = measure?.(guess, last!);
        if (!measured) return { line: UNKNOWN_LINE, proximity: 0 };
        const proximity = Math.max(0, Math.min(100, measured.proximity));
        const won = last!.result === 'won' && i === last!.guessCount - 1;
        const arrow = directionMap[measured.direction];
        const line = directionOnly
          ? directionLine(arrow, won)
          : attemptLine(proximity, arrow, won);
        return { line, proximity };
      },
    );
    const best = Math.max(0, ...attempts.map((a) => a.proximity));
    const lines = prebuilt ?? attempts.map((a) => a.line);

    return buildShareText({
      name,
      puzzle: puzzleNumberFor(firstPuzzle, last?.date ?? todayKeyLocal()),
      guessCount: showTries ? (last?.guessCount ?? maxGuesses) : undefined,
      maxGuesses: showTries ? maxGuesses : undefined,
      firstLine,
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
    prebuilt,
    firstLine,
    showTries,
  ]);

  return <ShareButton text={text} />;
}
