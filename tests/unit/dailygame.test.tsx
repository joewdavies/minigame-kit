// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { useDailyGame } from '../../src/game/useDailyGame';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import { createHistoryService } from '../../src/logic/history';

beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
});
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const config = { id: 'demo', name: 'Demo', maxGuesses: 3 } as GameConfig;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <MantineProvider>
    <LanguageProvider game="demo">
      <GameConfigContext.Provider value={config}>
        {children}
      </GameConfigContext.Provider>
    </LanguageProvider>
  </MantineProvider>
);
const answer = { code: 'FR', name: 'France' };
const day = '2026-01-05';
const setup = () => {
  const history = createHistoryService('demo', 'Demo');
  const hook = renderHook(() => useDailyGame({ answer, history, day }), {
    wrapper,
  });
  return { history, ...hook };
};

test('a new day starts empty and playing', () => {
  const { result } = setup();
  expect(result.current.guesses).toEqual(['', '', '']);
  expect(result.current.guessCount).toBe(0);
  expect(result.current.gameStatus).toBe('playing');
  expect(result.current.over).toBe(false);
  expect(result.current.value).toBe('');
});

test('guesses are saved by day, and a win is recorded once', () => {
  const { result, history } = setup();
  act(() => result.current.guess('Spain'));
  expect(result.current.guessCount).toBe(1);
  expect(
    JSON.parse(localStorage.getItem('demo:daily:2026-01-05:state')!),
  ).toEqual({
    guesses: ['Spain', '', ''],
    guessCount: 1,
    gameStatus: 'playing',
  });
  expect(history.getAll()).toHaveLength(0);
  act(() => result.current.guess('France'));
  expect(result.current.gameStatus).toBe('won');
  expect(localStorage.getItem('demo:daily:2026-01-05:finished')).toBe('won');
  const [record] = history.getAll();
  expect(history.getAll()).toHaveLength(1);
  expect(record).toMatchObject({
    date: day,
    countryCode: 'FR',
    countryName: 'France',
    result: 'won',
    guesses: ['Spain', 'France'],
    guessCount: 2,
  });
});

test('the last wrong guess loses', () => {
  const { result, history } = setup();
  act(() => result.current.guess('A'));
  act(() => result.current.guess('B'));
  act(() => result.current.guess('C'));
  expect(result.current.gameStatus).toBe('lost');
  expect(history.getAll()[0]).toMatchObject({ result: 'lost', guessCount: 3 });
});

test('a saved round resumes, and a finished one shows no reveal', () => {
  const first = setup();
  act(() => first.result.current.guess('Spain'));
  first.unmount();
  const second = setup();
  expect(second.result.current.guesses).toEqual(['Spain', '', '']);
  expect(second.result.current.guessCount).toBe(1);
  expect(second.result.current.endRevealDone).toBe(false);
  act(() => second.result.current.guess('France'));
  second.unmount();
  const third = setup();
  expect(third.result.current.gameStatus).toBe('won');
  expect(third.result.current.endRevealDone).toBe(true);
});

test('the finished marker wins over a stale saved state', () => {
  localStorage.setItem('demo:daily:2026-01-05:finished', 'lost');
  const { result } = setup();
  expect(result.current.gameStatus).toBe('lost');
  expect(result.current.over).toBe(true);
});

test('a broken saved state starts afresh', () => {
  localStorage.setItem('demo:daily:2026-01-05:state', '{nope');
  const { result } = setup();
  expect(result.current.guessCount).toBe(0);
});

test('the finish of the reveal is reported', () => {
  const { result } = setup();
  act(() => result.current.guess('Spain'));
  expect(result.current.endRevealDone).toBe(false);
  act(() => result.current.finishReveal());
  expect(result.current.endRevealDone).toBe(true);
});

test('useDailyGame passes the midnight setting on, and keeps the old default', () => {
  vi.useFakeTimers({ now: new Date(2026, 0, 5, 23, 58) });
  const history = createHistoryService('demo', 'Demo');
  const notify = renderHook(
    () => useDailyGame({ answer, history, day, atMidnight: 'notify' }),
    { wrapper },
  );
  const plain = renderHook(() => useDailyGame({ answer, history, day }), {
    wrapper,
  });
  act(() => vi.advanceTimersByTime(3 * 60_000));
  // "notify": told, with a way to move on. The default is the reload, and says nothing.
  expect(notify.result.current.newDay).toBe('2026-01-06');
  expect(typeof notify.result.current.startNewDay).toBe('function');
  expect(plain.result.current.newDay).toBeNull();
  vi.useRealTimers();
});
