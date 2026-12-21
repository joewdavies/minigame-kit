// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { useDailyRound } from '../../src/game/useDailyRound';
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
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

type Grid = { letters: string; hints: number; done: boolean };
const config = { id: 'grid', name: 'Grid', maxGuesses: 1 } as GameConfig;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <MantineProvider>
    <LanguageProvider game="grid">
      <GameConfigContext.Provider value={config}>
        {children}
      </GameConfigContext.Provider>
    </LanguageProvider>
  </MantineProvider>
);
const day = '2026-02-03';

const setup = (
  extra: { atMidnight?: 'reload' | 'notify'; day?: string } = {},
) => {
  const history = createHistoryService('grid', 'Grid');
  const hook = renderHook(
    () =>
      useDailyRound<Grid>({
        history,
        day,
        ...extra,
        initial: () => ({ letters: '', hints: 0, done: false }),
        status: (s) => (s.done ? 'won' : 'playing'),
        finish: (s) => ({ ...s, done: true }),
        // No country at all: a score and a detail.
        record: (s, status, date) =>
          history.buildRecord({
            date,
            result: status,
            score: s.hints,
            detail: s.letters,
          }),
      }),
    { wrapper },
  );
  return { history, ...hook };
};

test('an opaque state is saved by day under the kit key', () => {
  const { result } = setup();
  expect(result.current.state).toEqual({
    letters: '',
    hints: 0,
    done: false,
  });
  act(() => result.current.setState((s) => ({ ...s, letters: 'AB' })));
  expect(
    JSON.parse(localStorage.getItem('grid:daily:2026-02-03:state')!),
  ).toEqual({ letters: 'AB', hints: 0, done: false });
  expect(result.current.day).toBe(day);
  expect(result.current.over).toBe(false);
});

test('it resumes, and the page opens finished rounds as finished', () => {
  const first = setup();
  act(() => first.result.current.setState((s) => ({ ...s, letters: 'AB' })));
  first.unmount();
  const second = setup();
  expect(second.result.current.state.letters).toBe('AB');
  expect(second.result.current.restoredFinished).toBe(false);
  act(() =>
    second.result.current.setState((s) => ({ ...s, hints: 2, done: true })),
  );
  second.unmount();
  const third = setup();
  expect(third.result.current.gameStatus).toBe('won');
  expect(third.result.current.restoredFinished).toBe(true);
  expect(third.result.current.endRevealDone).toBe(true);
});

test('a finished round is recorded once, with no country', () => {
  const { result, history } = setup();
  expect(history.getAll()).toHaveLength(0);
  act(() =>
    result.current.setState((s) => ({
      ...s,
      letters: 'ABC',
      hints: 3,
      done: true,
    })),
  );
  expect(localStorage.getItem('grid:daily:2026-02-03:finished')).toBe('won');
  expect(history.getAll()).toHaveLength(1);
  expect(history.getAll()[0]).toMatchObject({
    date: day,
    result: 'won',
    score: 3,
    detail: 'ABC',
  });
  act(() => result.current.finishReveal());
  expect(history.getAll()).toHaveLength(1);
});

test('the finished marker wins over an older saved state', () => {
  localStorage.setItem(
    'grid:daily:2026-02-03:state',
    JSON.stringify({ letters: 'A', hints: 0, done: false }),
  );
  localStorage.setItem('grid:daily:2026-02-03:finished', 'won');
  const { result } = setup();
  expect(result.current.state.done).toBe(true);
  expect(result.current.over).toBe(true);
});

test('a state parse rejects starts the day afresh', () => {
  localStorage.setItem('grid:daily:2026-02-03:state', '{"letters": 5}');
  const history = createHistoryService('grid', 'Grid');
  const { result } = renderHook(
    () =>
      useDailyRound<Grid>({
        history,
        day,
        initial: () => ({ letters: '', hints: 0, done: false }),
        parse: (raw) =>
          typeof (raw as Grid).letters === 'string' ? (raw as Grid) : null,
        status: (s) => (s.done ? 'won' : 'playing'),
        record: (s, status, date) =>
          history.buildRecord({ date, result: status }),
      }),
    { wrapper },
  );
  expect(result.current.state.letters).toBe('');
});

test('the page reloads at local midnight', () => {
  vi.useFakeTimers();
  const reload = vi.fn();
  const original = window.location;
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...original, reload },
  });
  const { result } = setup();
  act(() => vi.advanceTimersByTime(24 * 3_600_000 + 2000));
  expect(reload).toHaveBeenCalled();
  // The default tells the game nothing: it is gone before it could matter.
  expect(result.current.newDay).toBeNull();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: original,
  });
});

// Local midnight of 4 Feb 2026 is two minutes away.
const evening = () => new Date(2026, 1, 3, 23, 58, 0);
const stubReload = () => {
  const reload = vi.fn();
  const original = window.location;
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...original, reload },
  });
  return {
    reload,
    restore: () =>
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: original,
      }),
  };
};

test('with atMidnight "notify" nothing reloads and the game is told', () => {
  vi.useFakeTimers({ now: evening() });
  const { reload, restore } = stubReload();
  const { result } = setup({ atMidnight: 'notify' });
  act(() => result.current.setState((s) => ({ ...s, letters: 'AB' })));
  expect(result.current.newDay).toBeNull();
  act(() => vi.advanceTimersByTime(3 * 60_000));
  expect(result.current.newDay).toBe('2026-02-04');
  // The round is as it was, on its own date.
  expect(result.current.day).toBe(day);
  expect(result.current.state.letters).toBe('AB');
  act(() => vi.advanceTimersByTime(24 * 3_600_000));
  expect(reload).not.toHaveBeenCalled();
  // Moving on is the game's call, and reloads.
  act(() => result.current.startNewDay());
  expect(reload).toHaveBeenCalledTimes(1);
  restore();
});

test('a device that slept through midnight is told when the page returns', () => {
  vi.useFakeTimers({ now: evening() });
  const { result } = setup({ atMidnight: 'notify' });
  // Asleep: the clock moves, no timer runs.
  vi.setSystemTime(new Date(2026, 1, 4, 7, 30));
  expect(result.current.newDay).toBeNull();
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(result.current.newDay).toBe('2026-02-04');
});

test('a tab coming back from the background, and a late or early timer, are covered', () => {
  vi.useFakeTimers({ now: evening() });
  const first = setup({ atMidnight: 'notify' });
  vi.setSystemTime(new Date(2026, 1, 4, 0, 5));
  act(() => {
    window.dispatchEvent(new Event('focus'));
  });
  expect(first.result.current.newDay).toBe('2026-02-04');
  first.unmount();
  // A clock set forward, with no event: the next look (within ten minutes).
  vi.setSystemTime(new Date(2026, 1, 3, 12, 0));
  const second = setup({ atMidnight: 'notify' });
  vi.setSystemTime(new Date(2026, 1, 4, 12, 0));
  expect(second.result.current.newDay).toBeNull();
  act(() => vi.advanceTimersByTime(10 * 60_000));
  expect(second.result.current.newDay).toBe('2026-02-04');
});

test('a round finished after midnight is recorded on its own date, and the streak goes on', () => {
  vi.useFakeTimers({ now: evening() });
  const { history, result, unmount } = setup({ atMidnight: 'notify' });
  act(() => vi.advanceTimersByTime(3 * 60_000));
  expect(result.current.newDay).toBe('2026-02-04');
  // Finished at 00:01 on the 4th: still the puzzle of the 3rd.
  act(() => result.current.setState((s) => ({ ...s, hints: 1, done: true })));
  expect(localStorage.getItem('grid:daily:2026-02-03:finished')).toBe('won');
  expect(localStorage.getItem('grid:daily:2026-02-04:finished')).toBeNull();
  expect(history.getAll().map((g) => g.date)).toEqual(['2026-02-03']);
  unmount();
  // The player moves on: the page opens on the new day, and it is won too.
  const next = setup({ atMidnight: 'notify', day: '2026-02-04' });
  expect(next.result.current.state.done).toBe(false);
  act(() => next.result.current.setState((s) => ({ ...s, done: true })));
  expect(history.getAll().map((g) => g.date)).toEqual([
    '2026-02-03',
    '2026-02-04',
  ]);
  expect(history.getUserStats(1).currentStreak).toBe(2);
});

test('after the reveal a result below the fold is scrolled to', () => {
  const { result } = setup();
  const scrollIntoView = vi.fn();
  const element = document.createElement('section');
  element.scrollIntoView = scrollIntoView;
  element.getBoundingClientRect = () => ({ top: 900 }) as DOMRect;
  (result.current.resultRef as { current: HTMLElement | null }).current =
    element;
  act(() => result.current.setState((s) => ({ ...s, done: true })));
  expect(scrollIntoView).not.toHaveBeenCalled();
  act(() => result.current.finishReveal());
  expect(scrollIntoView).toHaveBeenCalledTimes(1);
});

test('a player who scrolled during the reveal is not scrolled back', () => {
  const { result } = setup();
  const scrollIntoView = vi.fn();
  const element = document.createElement('section');
  element.scrollIntoView = scrollIntoView;
  element.getBoundingClientRect = () => ({ top: 900 }) as DOMRect;
  (result.current.resultRef as { current: HTMLElement | null }).current =
    element;
  act(() => result.current.setState((s) => ({ ...s, done: true })));
  act(() => {
    window.dispatchEvent(new Event('wheel'));
  });
  act(() => result.current.finishReveal());
  expect(scrollIntoView).not.toHaveBeenCalled();
});
