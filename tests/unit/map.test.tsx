// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useMapCrosshair } from '../../src/map/mapCrosshair';
import { buildShareText, directionLine } from '../../src/share/shareText';

afterEach(cleanup);

const key = (name: string, shiftKey = false) =>
  ({
    key: name,
    shiftKey,
    preventDefault() {},
  }) as unknown as React.KeyboardEvent;

test('the crosshair starts in the middle, moves, places and hides', () => {
  const onPlace = vi.fn();
  const { result } = renderHook(() =>
    useMapCrosshair({
      width: 200,
      height: 100,
      describe: (x, y) => `${x},${y}`,
      onPlace,
    }),
  );
  expect(result.current.position).toBeNull();

  act(() => result.current.onKeyDown(key('ArrowRight')));
  expect(result.current.position).toEqual({ x: 100, y: 50 });
  act(() => result.current.onKeyDown(key('ArrowRight')));
  expect(result.current.position).toEqual({ x: 108, y: 50 });
  act(() => result.current.onKeyDown(key('ArrowDown', true)));
  expect(result.current.position).toEqual({ x: 108, y: 90 });

  act(() => result.current.onKeyDown(key('Enter')));
  expect(onPlace).toHaveBeenCalledWith(108, 90);

  act(() => result.current.onKeyDown(key('Escape')));
  expect(result.current.position).toBeNull();
});

test('the crosshair stays inside the map', () => {
  const { result } = renderHook(() =>
    useMapCrosshair({
      width: 20,
      height: 20,
      describe: () => '',
      onPlace() {},
    }),
  );
  act(() => result.current.onKeyDown(key('ArrowLeft')));
  for (let i = 0; i < 5; i++) {
    act(() => result.current.onKeyDown(key('ArrowLeft', true)));
  }
  expect(result.current.position).toEqual({ x: 0, y: 10 });
});

test('a direction-only share has no percent and no squares', () => {
  const text = buildShareText({
    name: 'Peakle',
    puzzle: 7,
    guessCount: 2,
    maxGuesses: 6,
    streakLabel: 'Streak',
    streak: 1,
    lines: [directionLine('⬆', false), directionLine(undefined, true)],
    url: 'https://example.org/',
  });
  expect(text.split('\n')[0]).toBe('Peakle #7 2/6');
  expect(text).not.toMatch(/%|🟩|⬜/);
  expect(text).toContain('⬆');
});
