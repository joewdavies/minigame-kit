import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@mantine/hooks';
import {
  finishedKeyFor,
  msUntilLocalReset,
  stateKeyFor,
  todayKeyLocal,
} from '../logic/daily';
import type { GameResult, HistoryService } from '../logic/history';
import { useUserStats } from '../logic/useUserStats';
import { useGameConfig } from './config';
import { GameStatus } from './status';

export type FinishedStatus = typeof GameStatus.Won | typeof GameStatus.Lost;
type Finished = FinishedStatus;

export type DailyRoundOptions<State> = {
  history: HistoryService;
  /** The local day being played. */
  day?: string;
  /** The state of a day with nothing saved. */
  initial: () => State;
  /**
   * Make a state of what was saved (JSON, so untrusted). Return null to start
   * afresh. Default: use it as it is.
   */
  parse?: (saved: unknown) => State | null;
  /** How the round stands. */
  status: (state: State) => GameStatus;
  /**
   * Mark a state finished, for when the day's finished marker says so but the
   * saved state does not. Default: the saved state is kept.
   */
  finish?: (state: State, status: Finished) => State;
  /** What to put in the history once the round is finished. */
  record: (state: State, status: Finished, day: string) => GameResult;
  /** Record again when this changes (a different answer, say). */
  recordKey?: string;
  /**
   * What happens at local midnight. `'reload'` (the default) reloads the page,
   * as the games have always done. `'notify'` leaves the round alone: it keeps
   * its date for its saves, its result, the history and the streak, even if it
   * is finished after midnight. `newDay` says a new day has come (also after a
   * device slept through midnight or the tab came back from the background),
   * and the game calls `startNewDay` when it wants to move on.
   */
  atMidnight?: 'reload' | 'notify';
};

/**
 * One daily round of any game: saved by day, resumed, recorded once finished,
 * scrolled to the result after its reveal, and replaced at local midnight.
 * `State` is the game's own and is opaque here: the hook only stores it as
 * JSON and asks `status` how the round stands.
 */
export function useDailyRound<State>({
  history,
  day,
  initial,
  parse,
  status,
  finish,
  record,
  recordKey,
  atMidnight = 'reload',
}: DailyRoundOptions<State>) {
  const { id, maxGuesses } = useGameConfig();
  const [today] = useState(() => day ?? todayKeyLocal());
  const stateKey = stateKeyFor(id, today);
  const finishedKey = finishedKeyFor(id, today);

  const [state, setState] = useState<State>(() => {
    let saved: State | null = null;
    try {
      const raw = localStorage.getItem(stateKey);
      const json: unknown = raw ? JSON.parse(raw) : null;
      if (json) saved = parse ? parse(json) : (json as State);
    } catch {
      saved = null;
    }
    const marker = localStorage.getItem(finishedKey);
    const base = saved ?? initial();
    if ((marker === 'won' || marker === 'lost') && finish)
      return finish(base, marker);
    return base;
  });
  const gameStatus = status(state);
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
    localStorage.setItem(stateKey, JSON.stringify(state));
  }, [stateKey, state]);

  const { upsert } = useUserStats(history, maxGuesses);
  // The latest `record`, so a game need not keep it stable.
  const recordRef = useRef(record);
  useEffect(() => {
    recordRef.current = record;
  });

  useEffect(() => {
    if (gameStatus === GameStatus.Playing) return;
    // Mark finished so the day cannot be replayed.
    localStorage.setItem(finishedKey, gameStatus);
    upsert(recordRef.current(state, gameStatus, today));
  }, [gameStatus, state, upsert, today, finishedKey, recordKey]);

  const notify = atMidnight === 'notify';

  // A new puzzle at local midnight: the page reloads (the default).
  useEffect(() => {
    if (notify) return;
    const timer = window.setTimeout(
      () => window.location.reload(),
      msUntilLocalReset() + 1000,
    );
    return () => clearTimeout(timer);
  }, [notify]);

  // Or the round stays and the game is told. The day is the calendar day the
  // page opened on, whatever `day` says (a game may play another date).
  const [openedOn] = useState(() => todayKeyLocal());
  const [newDay, setNewDay] = useState<string | null>(null);
  useEffect(() => {
    if (!notify) return;
    let timer: number | undefined;
    const check = () => {
      window.clearTimeout(timer);
      const now = todayKeyLocal();
      if (now !== openedOn) {
        setNewDay(now);
        return;
      }
      // Never a long wait: a timer is late after sleep, and wrong if the clock
      // or the time zone changes. Looking again also on return to the page.
      timer = window.setTimeout(
        check,
        Math.min(msUntilLocalReset() + 1000, 10 * 60_000),
      );
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    check();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', check);
      window.removeEventListener('pageshow', check);
    };
  }, [notify, openedOn]);
  const startNewDay = useCallback(() => window.location.reload(), []);

  return {
    state,
    setState,
    /** The day being played, "YYYY-MM-DD". */
    day: today,
    gameStatus,
    over: gameStatus !== GameStatus.Playing,
    /** The round was finished when the page opened. */
    restoredFinished,
    endRevealDone,
    finishReveal: useCallback(() => setEndRevealDone(true), []),
    resultRef,
    /**
     * With `atMidnight: 'notify'`: the new local day, once it has come; else
     * null. The round in progress is untouched.
     */
    newDay,
    /** Move to the new day's round (reloads the page, as midnight used to). */
    startNewDay,
  };
}
