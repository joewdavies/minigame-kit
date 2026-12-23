// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import { EndDialog } from '../../src/result/EndDialog';

beforeAll(() => {
  // Reduced motion: no wait for the confetti.
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('reduce'),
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
