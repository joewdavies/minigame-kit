// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import { AnswerCard } from '../../src/result/GameResult';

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

const config = { id: 'demo', name: 'Demo', maxGuesses: 6 } as GameConfig;
const card = (props: Partial<Parameters<typeof AnswerCard>[0]> = {}) =>
  render(
    <MantineProvider>
      <LanguageProvider game="demo">
        <GameConfigContext.Provider value={config}>
          <AnswerCard
            answer={{ code: 'BY', name: 'Belarus', label: 'Belarus' }}
            gameStatus="won"
            guessCount={3}
            share={null}
            {...props}
          />
        </GameConfigContext.Provider>
      </LanguageProvider>
    </MantineProvider>,
  );
const more = () => screen.queryByRole('region', { name: 'More daily games' });

test('the result card names the answer, with the flag and other games', () => {
  card();
  expect(screen.getByRole('heading', { name: 'You won!' })).toBeTruthy();
  expect(screen.getByText('Belarus')).toBeTruthy();
  expect(screen.getByText('3/6')).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Belarus flag' })).toBeTruthy();
  expect(more()).not.toBeNull();
});

test('a game can add a detail and place the other games itself', () => {
  card({ detail: '3,715 m · Spain', showFlag: false, moreGames: false });
  expect(screen.getByText('3,715 m · Spain')).toBeTruthy();
  expect(screen.queryByRole('img')).toBeNull();
  expect(more()).toBeNull();
});
