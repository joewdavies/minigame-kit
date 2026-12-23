import { useCallback, useEffect, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { announce } from '../a11y/announce';
import { useLanguage } from '../i18n/LanguageProvider';
import type { HistoryService } from '../logic/history';
import { useGameConfig } from './config';
import { GameStatus } from './status';
import { useDailyRound } from './useDailyRound';

type PersistedRound = {
  guesses: string[];
  guessCount: number;
  gameStatus: GameStatus;
};

type Options = {
  /** Today's answer; `name` is what a winning guess equals. */
  answer: { code: string; name: string };
  history: HistoryService;
  /** The local day being played. */
  day?: string;
  /** What happens at local midnight: see `useDailyRound`. */
  atMidnight?: 'reload' | 'notify';
};

type Setter<T> = T | ((previous: T) => T);
const resolve = <T>(next: Setter<T>, previous: T): T =>
  typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;

/**
 * One daily round, as Statle plays it: saved by day, recorded once finished,
 * celebrated after the last reveal, and replaced at local midnight. It is
 * `useDailyRound` with a state of guesses.
 */
export function useDailyGame({ answer, history, day, atMidnight }: Options) {
  const { maxGuesses } = useGameConfig();
  const { t } = useLanguage();
  const [value, setValue] = useState('');

  const round = useDailyRound<PersistedRound>({
    history,
    day,
    atMidnight,
    initial: () => ({
      guesses: Array(maxGuesses).fill(''),
      guessCount: 0,
      gameStatus: GameStatus.Playing,
    }),
    parse: (saved) => {
      const round = saved as Partial<PersistedRound>;
      return {
        guesses: round.guesses ?? Array(maxGuesses).fill(''),
        guessCount: round.guessCount ?? 0,
        gameStatus: round.gameStatus ?? GameStatus.Playing,
      };
    },
    status: (state) => state.gameStatus,
    finish: (state, gameStatus) => ({ ...state, gameStatus }),
    record: (state, gameStatus, date) =>
      history.buildRecord({
        date,
        countryCode: answer.code,
        countryName: answer.name,
        result: gameStatus,
        guesses: state.guesses.filter(Boolean).slice(0, state.guessCount),
      }),
    recordKey: `${answer.code}|${answer.name}`,
  });
  const { state, setState, gameStatus, endRevealDone, restoredFinished } =
    round;
  const { guesses, guessCount } = state;

  const setGuesses = useCallback(
    (next: Setter<string[]>) =>
      setState((s) => ({ ...s, guesses: resolve(next, s.guesses) })),
    [setState],
  );
  const setGuessCount = useCallback(
    (next: Setter<number>) =>
      setState((s) => ({ ...s, guessCount: resolve(next, s.guessCount) })),
    [setState],
  );
  const setGameStatus = useCallback(
    (next: Setter<GameStatus>) =>
      setState((s) => ({ ...s, gameStatus: resolve(next, s.gameStatus) })),
    [setState],
  );

  // A win shows itself: the row's reveal, then the result. Screen readers see
  // neither, so say it, but not again when a finished game is reopened.
  useEffect(() => {
    if (gameStatus === GameStatus.Won && endRevealDone && !restoredFinished) {
      announce(t('You won!'));
    }
  }, [gameStatus, endRevealDone, restoredFinished, t]);

  useEffect(() => {
    if (gameStatus === GameStatus.Lost && endRevealDone) {
      notifications.show({
        color: 'red',
        message: t('Game over, try again tomorrow!'),
      });
    }
  }, [gameStatus, endRevealDone, t]);

  /** Record a valid, new guess. */
  const guess = useCallback(
    (name: string) => {
      const patch: Partial<PersistedRound> = {};
      if (guessCount < maxGuesses) {
        const next = [...guesses];
        next[guessCount] = name;
        patch.guesses = next;
        patch.guessCount = guessCount + 1;
        setValue('');
      }
      if (answer.name === name) patch.gameStatus = GameStatus.Won;
      else if (guessCount === maxGuesses - 1)
        patch.gameStatus = GameStatus.Lost;
      setState((s) => ({ ...s, ...patch }));
    },
    [guessCount, guesses, answer.name, maxGuesses, setState],
  );

  return {
    value,
    setValue,
    /** The round was finished when the page opened. */
    restoredFinished,
    guesses,
    setGuesses,
    guessCount,
    setGuessCount,
    gameStatus,
    setGameStatus,
    guess,
    over: round.over,
    endRevealDone,
    finishReveal: round.finishReveal,
    resultRef: round.resultRef,
    newDay: round.newDay,
    startNewDay: round.startNewDay,
  };
}
