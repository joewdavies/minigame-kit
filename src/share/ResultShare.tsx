import { useMemo } from 'react';
import { useGameConfig } from '../game/config';
import { useLanguage } from '../i18n/LanguageProvider';
import { directionMap, type DirectionKey } from '../logic/geo';
import type { GameResult, HistoryService } from '../logic/history';
import { useUserStats } from '../logic/useUserStats';
import { ShareButton } from './ShareButton';
import { attemptLine, buildShareText } from './shareText';

export type Measure = (
  guess: string,
  game: GameResult,
) => { proximity: number; direction: DirectionKey } | null;

/** The share button for the last finished game. */
export function ResultShare({
  history,
  measure,
}: {
  history: HistoryService;
  /** How near a stored guess was; the game's own rules. */
  measure: Measure;
}) {
  const { name, url, maxGuesses } = useGameConfig();
  const { userStats } = useUserStats(history, maxGuesses);
  const { t, language } = useLanguage();
  const last = userStats?.lastGame;

  const text = useMemo(() => {
    let best = 0;
    const lines = (last?.guesses ?? []).map((guess, i) => {
      const measured = measure(guess, last!);
      if (!measured) return '⬜⬜⬜⬜⬜';
      const proximity = Math.max(0, Math.min(100, measured.proximity));
      best = Math.max(best, proximity);
      const won = last!.result === 'won' && i === last!.guessCount - 1;
      return attemptLine(proximity, directionMap[measured.direction], won);
    });

    return buildShareText({
      name,
      date: new Intl.DateTimeFormat(language).format(new Date()),
      guessCount: last?.guessCount ?? maxGuesses,
      maxGuesses,
      percent: last?.result === 'won' ? 100 : Math.round(best),
      streakLabel: t('Current Win Streak'),
      streak: userStats?.currentStreak ?? 0,
      lines,
      url,
    });
  }, [last, userStats, language, t, name, url, maxGuesses, measure]);

  return <ShareButton text={text} />;
}
