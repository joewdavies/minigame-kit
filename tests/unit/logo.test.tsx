// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { ChristmasProvider } from '../../src/christmas/ChristmasProvider';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { Logo } from '../../src/header/Logo';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';

beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
});
afterEach(cleanup);

const show = (more: Partial<GameConfig>, switcher?: React.ReactNode) =>
  render(
    <MantineProvider>
      <LanguageProvider game="demo">
        <GameConfigContext.Provider
          value={{ name: 'Demo', logo: {}, ...more } as GameConfig}
        >
          <ChristmasProvider game="demo">
            <Logo switcher={switcher} />
          </ChristmasProvider>
        </GameConfigContext.Provider>
      </LanguageProvider>
    </MantineProvider>,
  );

test('the logo is the name alone by default', () => {
  show({});
  const title = screen.getByRole('heading', { name: 'DEMO' });
  expect(title.children).toHaveLength(0);
  expect(document.querySelector('.mgk-byline')).toBeNull();
});

test('an edition is a lighter end of the same title', () => {
  show({ name: 'Demo UK', edition: 'UK' });
  const title = screen.getByRole('heading', { name: 'DEMO UK' });
  expect(title.children).toHaveLength(1);
  expect(title.firstElementChild!.textContent).toBe('UK');
});

test('a byline stands under the logo', () => {
  show({ byline: 'by Joseph Davies' });
  expect(screen.getByText('by Joseph Davies').className).toContain(
    'mgk-byline',
  );
});

test('a switcher stands beside the title, not in its name', () => {
  show({ name: 'Demo UK', edition: 'UK' }, <button>Change</button>);
  screen.getByRole('heading', { name: 'DEMO UK' });
  screen.getByRole('button', { name: 'Change' });
});
