// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { ChristmasProvider } from '../../src/christmas/ChristmasProvider';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { GameLayout } from '../../src/game/GameLayout';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';

beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
  // The bundled list of games.
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
});
afterEach(cleanup);

const config = { id: 'peakle', name: 'Peakle', maxGuesses: 6 } as GameConfig;
const layout = (about?: string[]) =>
  render(
    <MantineProvider>
      <GameConfigContext.Provider value={config}>
        <LanguageProvider game="peakle">
          <ChristmasProvider game="peakle">
            <GameLayout header="Header" prompt="Prompt" playing about={about}>
              The game
            </GameLayout>
          </ChristmasProvider>
        </LanguageProvider>
      </GameConfigContext.Provider>
    </MantineProvider>,
  );

test('no About section by default', () => {
  const { container } = layout();
  expect(container.querySelector('.mgk-about, .mgk-first-screen')).toBeNull();
  expect(screen.queryByRole('link')).toBeNull();
});

test('about: the paragraphs and the other games, after the game', () => {
  const { container } = layout(['First.', 'Second.']);
  const about = screen.getByRole('region', { name: 'About Peakle' });
  expect(about.textContent).toContain('First.');
  expect(about.textContent).toContain('Second.');
  const links = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
  expect(links).toContain('/statle/');
  expect(links).not.toContain('/peakle/');
  const game = container.querySelector('.mgk-first-screen')!;
  expect(game.textContent).toContain('The game');
  expect(game.contains(about)).toBe(false);
});
