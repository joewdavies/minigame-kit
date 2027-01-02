// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import { EndDialog } from '../../src/result/EndDialog';
import { durations } from '../../src/tokens';

let reduced = true;
beforeEach(() => {
  // Reduced motion: no confetti to wait for.
  reduced = true;
});
beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: reduced && query.includes('reduce'),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

const config = { id: 'demo', name: 'Demo', maxGuesses: 6 } as GameConfig;
const dialog = (props: Partial<Parameters<typeof EndDialog>[0]> = {}) => {
  const result = createRef<HTMLElement>();
  const ui = (ready: boolean) => (
    <MantineProvider>
      <LanguageProvider game="demo">
        <GameConfigContext.Provider value={config}>
          <section ref={result}>
            <button>First in the result</button>
          </section>
          <EndDialog
            gameStatus="won"
            ready={ready}
            resultRef={result}
            headline="Belarus"
            score="3/6"
            share={<button>Share result</button>}
            {...props}
          />
        </GameConfigContext.Provider>
      </LanguageProvider>
    </MantineProvider>
  );
  const view = render(ui(false));
  return { end: () => view.rerender(ui(true)) };
};

test('it opens when the round ends, with the answer, the games and Share', async () => {
  const { end } = dialog();
  expect(screen.queryByRole('dialog')).toBeNull();
  end();
  expect(await screen.findByRole('dialog', { name: 'You won!' })).toBeTruthy();
  expect(screen.getByText('Belarus')).toBeTruthy();
  expect(screen.getByText('3/6')).toBeTruthy();
  expect(
    screen.getByRole('heading', { name: 'More daily games' }),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Share result' })).toBeTruthy();
});

test('what to play next comes before the other games', async () => {
  const { end } = dialog({ next: <a href="?in=uk">Play the UK version</a> });
  end();
  const next = await screen.findByRole('link', { name: 'Play the UK version' });
  const games = screen.getByRole('heading', { name: 'More daily games' });
  expect(
    next.compareDocumentPosition(games) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test('a lost round says so', async () => {
  dialog({ gameStatus: 'lost' }).end();
  expect(await screen.findByRole('dialog', { name: 'Game over' })).toBeTruthy();
});

test('"See result" closes it and moves the focus to the result', async () => {
  dialog().end();
  fireEvent.click(await screen.findByRole('button', { name: 'See result' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() =>
    expect(document.activeElement?.textContent).toBe('First in the result'),
  );
});

test('it waits until the confetti is over', () => {
  reduced = false;
  vi.useFakeTimers();
  try {
    dialog().end();
    act(() => vi.advanceTimersByTime(durations.celebration - 1));
    expect(screen.queryByRole('dialog')).toBeNull();
    // The rest of the wait, and a few frames for the dialog to mount.
    for (let i = 0; i < 10; i++) act(() => vi.advanceTimersByTime(20));
    expect(screen.getByRole('dialog', { name: 'You won!' })).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});

test('the flag shows on a win only, and only if asked for', async () => {
  const flags = () => document.querySelectorAll('img[src*="/by.png"]').length;
  dialog({ flag: 'BY' }).end();
  await screen.findByRole('dialog');
  expect(flags()).toBe(1);
  cleanup();
  dialog().end();
  await screen.findByRole('dialog');
  expect(flags()).toBe(0);
  cleanup();
  dialog({ flag: 'BY', gameStatus: 'lost' }).end();
  await screen.findByRole('dialog');
  expect(flags()).toBe(0);
});
