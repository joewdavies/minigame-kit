// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { ChristmasProvider } from '../../src/christmas/ChristmasProvider';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { HelpAbout } from '../../src/header/HelpAbout';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';

beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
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

test.each([['https://github.com/me/game'], [undefined]])(
  'the GitHub button follows repoUrl: %s',
  async (repoUrl) => {
    const config = { id: 'demo', name: 'Demo', repoUrl } as GameConfig;
    render(
      <MantineProvider>
        <LanguageProvider game="demo">
          <GameConfigContext.Provider value={config}>
            <ChristmasProvider game="demo">
              <HelpAbout rules={null} about={null} />
            </ChristmasProvider>
          </GameConfigContext.Provider>
        </LanguageProvider>
      </MantineProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Help & About' }));
    await screen.findByRole('link', { name: /Buy Me A Coffee/ });
    expect(
      screen.queryByRole('link', { name: 'GitHub' })?.getAttribute('href'),
    ).toBe(repoUrl);
  },
);
