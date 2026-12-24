// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import { GameMap, type GameMapProps } from '../../src/map/GameMap';
import { covered, HOME_VIEW, toDrawing, zoomAt } from '../../src/map/view';

const LIMITS = [1, 8] as const;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    new Proxy({}, { get: () => () => {}, set: () => true }) as never,
  );
  HTMLElement.prototype.setPointerCapture = () => {};
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function map(props: Partial<GameMapProps> = {}) {
  const views: number[][] = [];
  render(
    <MantineProvider>
      <LanguageProvider game="demo">
        <GameMap
          paint={() => {}}
          over={(_, { view }) => void views.push([view.k, view.x, view.y])}
          onSize={() => {}}
          subject="IE"
          zoom={LIMITS}
          clamp={(view) => view}
          label="A map"
          {...props}
        />
      </LanguageProvider>
    </MantineProvider>,
  );
  const canvas = screen.getByLabelText('A map');
  const pointer = (
    type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel',
    x: number,
    y: number,
    id = 1,
    pointerType = 'touch',
  ) => {
    const event = createEvent[type](canvas, { button: 0 });
    for (const [key, value] of Object.entries({
      clientX: x,
      clientY: y,
      pointerId: id,
      pointerType,
      timeStamp: Date.now(),
    }))
      Object.defineProperty(event, key, { value });
    fireEvent(canvas, event);
  };
  const tap = (x: number, y: number) => {
    pointer('pointerDown', x, y);
    act(() => void vi.advanceTimersByTime(40));
    pointer('pointerUp', x, y);
  };
  const wait = (ms = 400) => act(() => void vi.advanceTimersByTime(ms));
  return { canvas, pointer, tap, wait, view: () => views.at(-1) };
}

test('a tap is told at once, and a double tap takes it back and zooms on its spot', () => {
  const undo = vi.fn();
  const onTap = vi.fn(() => undo);
  const { tap, wait, view } = map({ onTap });
  tap(100, 50);
  expect(onTap).toHaveBeenCalledTimes(1);
  expect(onTap.mock.calls[0]).toEqual([{ x: 100, y: 50 }, HOME_VIEW]);
  expect(undo).not.toHaveBeenCalled();
  wait(60);
  tap(102, 51);
  expect(onTap).toHaveBeenCalledTimes(1);
  expect(undo).toHaveBeenCalledTimes(1);
  wait();
  expect(view()).toEqual([2, -102, -51]);
});

test('two slow taps are two taps, and the map stays', () => {
  const onTap = vi.fn();
  const { tap, wait, view } = map({ onTap });
  tap(100, 50);
  wait(500);
  tap(100, 50);
  wait();
  expect(onTap).toHaveBeenCalledTimes(2);
  expect(view()).toEqual([1, 0, 0]);
});

test('a double tap at the closest zoom goes home', () => {
  const { tap, wait, view } = map({ zoom: [1, 2] });
  for (const k of [2, 1]) {
    tap(100, 50);
    wait(60);
    tap(100, 50);
    wait(1000);
    expect(view()![0]).toBe(k);
  }
});

test('one finger leaves the map alone and says so, two fingers move it', () => {
  const { pointer, wait, view } = map();
  pointer('pointerDown', 100, 100);
  pointer('pointerMove', 100, 160);
  pointer('pointerCancel', 100, 160);
  wait();
  expect(view()).toEqual([1, 0, 0]);
  expect(
    screen.getByText('Use two fingers to move the map').className,
  ).toContain('mgk-map-hint-on');
  pointer('pointerDown', 100, 100, 1);
  pointer('pointerDown', 200, 100, 2);
  pointer('pointerMove', 300, 100, 2);
  wait();
  expect(view()![0]).toBe(2);
});

test('on a board one finger moves the map, and a drag is no tap', () => {
  const onTap = vi.fn();
  const { pointer, wait, view } = map({ oneFinger: 'map', onTap });
  pointer('pointerDown', 100, 100);
  pointer('pointerMove', 104, 100);
  wait(20);
  expect(view()).toEqual([1, 0, 0]);
  pointer('pointerMove', 130, 110);
  pointer('pointerUp', 130, 110);
  wait();
  expect(view()).toEqual([1, 30, 10]);
  expect(onTap).not.toHaveBeenCalled();
});

test('a moving map moves its picture, and is drawn again once it is still', () => {
  const paint = vi.fn();
  const { pointer, wait } = map({ oneFinger: 'map', paint });
  wait();
  const before = paint.mock.calls.length;
  pointer('pointerDown', 100, 100);
  for (let x = 112; x < 160; x += 4) {
    pointer('pointerMove', x, 100);
    wait(16);
  }
  expect(paint).toHaveBeenCalledTimes(before);
  wait();
  expect(paint).toHaveBeenCalledTimes(before + 1);
});

test('what fades in goes on fading while the map moves', () => {
  let fading = true;
  const paint = vi.fn(() => fading);
  const { pointer, wait } = map({ paint, oneFinger: 'map' });
  pointer('pointerDown', 100, 100);
  pointer('pointerMove', 120, 100);
  for (let x = 121; x < 126; x++) {
    const before = paint.mock.calls.length;
    pointer('pointerMove', x, 100);
    wait(17);
    expect(paint.mock.calls.length).toBeGreaterThan(before);
  }
  // Done: from here on only the picture moves.
  fading = false;
  pointer('pointerMove', 127, 100);
  wait(17);
  const done = paint.mock.calls.length;
  pointer('pointerMove', 128, 100);
  wait(17);
  expect(paint).toHaveBeenCalledTimes(done);
});

test('the buttons and keys zoom, and Reset view goes home', () => {
  const { canvas, wait, view } = map();
  expect(screen.queryByLabelText('Reset view')).toBeNull();
  fireEvent.click(screen.getByLabelText('Zoom in'));
  wait();
  expect(view()![0]).toBeCloseTo(1.6);
  fireEvent.click(screen.getByLabelText('Reset view'));
  wait();
  expect(view()).toEqual([1, 0, 0]);
  fireEvent.keyDown(canvas, { key: '+' });
  wait();
  expect(view()![0]).toBeCloseTo(1.4);
});

test('Reset view leaves the focus on the map', () => {
  const { canvas } = map();
  fireEvent.click(screen.getByLabelText('Zoom in'));
  fireEvent.click(screen.getByLabelText('Reset view'));
  expect(document.activeElement).toBe(canvas);
});

test('the browser keeps its own shortcuts', () => {
  const { canvas, wait, view } = map();
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey'])
    expect(fireEvent.keyDown(canvas, { key: '+', [modifier]: true })).toBe(
      true,
    );
  wait();
  expect(view()).toEqual([1, 0, 0]);
});

test('a new size never draws the old, emptied picture', () => {
  let resized = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  const widths: number[] = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    new Proxy(
      {},
      {
        get: (_, name) => (picture?: HTMLCanvasElement) => {
          if (name === 'drawImage') widths.push(picture!.width);
        },
        set: () => true,
      },
    ) as never,
  );
  const { wait } = map();
  wait();
  widths.length = 0;
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(500);
  act(() => resized());
  wait();
  expect(widths.length).toBeGreaterThan(0);
  expect(Math.min(...widths)).toBeGreaterThan(0);
});

// A phone's GPU goes while the browser is away: both canvases are emptied and
// draw nothing until each is given back, at times after the return.
test.each(['visibilitychange', 'pageshow', 'focus', 'resume'])(
  'the map comes back after a lost canvas and %s',
  (name) => {
    type State = { lost: boolean; inked: boolean };
    const states = new Map<HTMLCanvasElement, State>();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      function (this: HTMLCanvasElement) {
        const state = { lost: false, inked: false };
        states.set(this, state);
        const calls: Record<string, unknown> = {
          clearRect: () => (state.inked = false),
          fillRect: () => (state.inked ||= !state.lost),
          drawImage: (from: HTMLCanvasElement) =>
            (state.inked ||= !state.lost && states.get(from)!.inked),
        };
        return new Proxy(calls, {
          get: (_, key: string) => calls[key] ?? (() => {}),
          set: () => true,
        }) as never;
      },
    );
    const { canvas, wait } = map({
      paint: (context) => context.fillRect(0, 0, 1, 1),
      over: undefined,
    });
    const screenState = states.get(canvas as HTMLCanvasElement)!;
    const lose = () => {
      const all = [...states];
      for (const [, state] of all)
        Object.assign(state, { lost: true, inked: false });
      return all;
    };
    const giveBack = (all: [HTMLCanvasElement, State][]) => {
      // The one on screen first, its picture later.
      for (const [element, state] of all) {
        state.lost = false;
        act(() => void element.dispatchEvent(new Event('contextrestored')));
        wait();
      }
    };
    const back = () =>
      act(() => {
        const target = ['pageshow', 'focus'].includes(name) ? window : document;
        target.dispatchEvent(new Event(name));
      });

    // Given back after the return.
    let all = lose();
    back();
    wait();
    giveBack(all);
    expect(screenState.inked).toBe(true);

    // Noticed only after the return.
    back();
    wait();
    all = lose();
    giveBack(all);
    expect(screenState.inked).toBe(true);

    // Emptied without a word.
    lose().forEach(([, state]) => (state.lost = false));
    back();
    expect(screenState.inked).toBe(true);
  },
);

test('names that keep fading do not hold off the sharp map', () => {
  const paint = vi.fn();
  const { wait } = map({ paint, over: () => true });
  wait();
  fireEvent.click(screen.getByLabelText('Zoom in'));
  wait(1000);
  expect(paint.mock.calls.at(-1)![1].view.k).toBeCloseTo(1.6);
});

test('a key the game deals with does not move the map', () => {
  const { canvas, wait, view } = map({ onKeyDown: () => true });
  fireEvent.keyDown(canvas, { key: '+' });
  wait();
  expect(view()).toEqual([1, 0, 0]);
});

test('Escape leaves full screen', () => {
  map();
  fireEvent.click(screen.getByLabelText('Full screen'));
  expect(screen.getByRole('dialog', { name: 'Full screen map' })).toBeTruthy();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('an Escape the game used does not leave full screen', () => {
  const { canvas } = map({
    onKeyDown: (event) => {
      event.preventDefault();
      return true;
    },
  });
  fireEvent.click(screen.getByLabelText('Full screen'));
  fireEvent.keyDown(canvas, { key: 'Escape' });
  expect(screen.getByRole('dialog')).toBeTruthy();
});

test('zoomAt keeps its point still, within the limits', () => {
  const view = zoomAt({ k: 1, x: 10, y: 20 }, 3, 50, 60, LIMITS);
  expect(toDrawing(view, [50, 60])).toEqual(
    toDrawing({ k: 1, x: 10, y: 20 }, [50, 60]),
  );
  expect(zoomAt(HOME_VIEW, 100, 0, 0, LIMITS).k).toBe(8);
  expect(zoomAt(HOME_VIEW, 0.1, 0, 0, LIMITS).k).toBe(1);
});

test('covered: within the margin, and not past it', () => {
  const margin = { x: 100, y: 75 };
  const at = (x: number, k = 1) =>
    covered({ k, x, y: 0 }, HOME_VIEW, 400, 300, margin);
  expect(at(100)).toBe(true);
  expect(at(102)).toBe(false);
  expect(at(0, 0.5)).toBe(false);
});
