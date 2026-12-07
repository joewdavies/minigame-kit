import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { announce } from '../a11y/announce';
import { useLanguage } from '../i18n/LanguageProvider';
import {
  finishedKeyFor,
  msUntilLocalReset,
  stateKeyFor,
  todayKeyLocal,
} from '../logic/daily';
import type { HistoryService } from '../logic/history';
import { useUserStats } from '../logic/useUserStats';
import { useGameConfig } from './config';
import { GameStatus } from './status';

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
};

/**
 * One daily round, as Statle plays it: saved by day, recorded once finished,
 * celebrated after the last reveal, and replaced at local midnight.
 */
export function useDailyGame({ answer, history, day }: Options) {
  const { id, maxGuesses } = useGameConfig();
  const { t } = useLanguage();
  const [today] = useState(() => day ?? todayKeyLocal());
  const stateKey = stateKeyFor(id, today);
  const finishedKey = finishedKeyFor(id, today);

  const persisted: PersistedRound | null = useMemo(() => {
    try {
      const raw = localStorage.getItem(stateKey);
      return raw ? (JSON.parse(raw) as PersistedRound) : null;
    } catch {
      return null;
    }
  }, [stateKey]);

  const [value, setValue] = useState('');
  const [guesses, setGuesses] = useState<string[]>(
    () => persisted?.guesses ?? Array(maxGuesses).fill(''),
  );
  const [guessCount, setGuessCount] = useState(persisted?.guessCount ?? 0);
  const [gameStatus, setGameStatus] = useState<GameStatus>(() => {
    const finished = localStorage.getItem(finishedKey);
    if (finished === 'won') return GameStatus.Won;
    if (finished === 'lost') return GameStatus.Lost;
    return persisted?.gameStatus ?? GameStatus.Playing;
  });
  const [restoredFinished] = useState(() => gameStatus !== GameStatus.Playing);
  const [endRevealDone, setEndRevealDone] = useState(restoredFinished);
  const resultRef = useRef<HTMLElement>(null);
  const userInterruptedReveal = useRef(false);
  const resultScrollHandled = useRef(false);
  const reducedMotion = useReducedMotion();

  // A player who scrolls during the reveal is not scrolled back.
  useEffect(() => {
    if (restoredFinished || gameStatus === GameStatus.Playing || endRevealDone)
      return;
    const interrupt = () => {
      userInterruptedReveal.current = true;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const keys = [
        'ArrowDown',
        'ArrowUp',
        'PageDown',
        'PageUp',
        'Home',
        'End',
        ' ',
      ];
      if (keys.includes(event.key)) interrupt();
    };
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchmove', interrupt, { passive: true });
    window.addEventListener('pointerdown', interrupt, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchmove', interrupt);
      window.removeEventListener('pointerdown', interrupt);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [gameStatus, endRevealDone, restoredFinished]);

  useEffect(() => {
    const result = resultRef.current;
    if (
      !endRevealDone ||
      restoredFinished ||
      userInterruptedReveal.current ||
      resultScrollHandled.current ||
      !result
    )
      return;
    resultScrollHandled.current = true;
    const top = result.getBoundingClientRect().top;
    const canvas = result.querySelector('canvas')?.getBoundingClientRect();
    if (
      top < 0 ||
      (top > 16 &&
        (top < 0 ||
          top > window.innerHeight * 0.3 ||
          (canvas && canvas.bottom > window.innerHeight)))
    ) {
      result.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, [endRevealDone, restoredFinished, reducedMotion]);

  useEffect(() => {
    const payload: PersistedRound = { guesses, guessCount, gameStatus };
    localStorage.setItem(stateKey, JSON.stringify(payload));
  }, [stateKey, guesses, guessCount, gameStatus]);

  const { upsert } = useUserStats(history, maxGuesses);

  useEffect(() => {
    if (gameStatus === GameStatus.Playing) return;
    // Mark finished so the day cannot be replayed.
    localStorage.setItem(finishedKey, gameStatus);
    upsert(
      history.buildRecord({
        date: today,
        countryCode: answer.code,
        countryName: answer.name,
        result: gameStatus,
        guesses: guesses.filter(Boolean).slice(0, guessCount),
      }),
    );
  }, [
    gameStatus,
    guessCount,
    guesses,
    answer.code,
    answer.name,
    upsert,
    history,
    today,
    finishedKey,
  ]);

  // A new puzzle at local midnight.
  useEffect(() => {
    const timer = window.setTimeout(
      () => window.location.reload(),
      msUntilLocalReset() + 1000,
    );
    return () => clearTimeout(timer);
  }, []);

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
      if (guessCount < maxGuesses) {
        const next = [...guesses];
        next[guessCount] = name;
        setGuesses(next);
        setGuessCount(guessCount + 1);
        setValue('');
      }
      if (answer.name === name) setGameStatus(GameStatus.Won);
      else if (guessCount === maxGuesses - 1) setGameStatus(GameStatus.Lost);
    },
    [guessCount, guesses, answer.name, maxGuesses],
  );

  return {
    value,
    setValue,
    guesses,
    setGuesses,
    guessCount,
    setGuessCount,
    gameStatus,
    setGameStatus,
    guess,
    over: gameStatus !== GameStatus.Playing,
    endRevealDone,
    finishReveal: useCallback(() => setEndRevealDone(true), []),
    resultRef,
  };
}
