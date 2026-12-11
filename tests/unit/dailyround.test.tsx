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

const setup = () => {
  const history = createHistoryService('grid', 'Grid');
  const hook = renderHook(
    () =>
      useDailyRound<Grid>({
        history,
        day,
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
  setup();
  act(() => vi.advanceTimersByTime(24 * 3_600_000 + 2000));
  expect(reload).toHaveBeenCalled();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: original,
  });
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
