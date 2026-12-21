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

test('the result card names the answer, with the flag', () => {
  card();
  expect(screen.getByRole('heading', { name: 'You won!' })).toBeTruthy();
  expect(screen.getByText('Belarus')).toBeTruthy();
  expect(screen.getByText('3/6')).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Belarus flag' })).toBeTruthy();
});

test('a game can add a detail and leave out the flag', () => {
  card({ detail: '3,715 m · Spain', showFlag: false });
  expect(screen.getByText('3,715 m · Spain')).toBeTruthy();
  expect(screen.queryByRole('img')).toBeNull();
});

test('by default the card shows the title, tries, answer and Wikipedia', () => {
  card();
  expect(screen.getByText('3/6')).toBeTruthy();
  expect(screen.getByText('Belarus')).toBeTruthy();
  expect(screen.getByRole('link', { name: /Wikipedia page/ })).toBeTruthy();
  expect(screen.getByRole('link', { name: /Wikipedia page/ })).toHaveProperty(
    'href',
    'https://en.wikipedia.org/wiki/Belarus',
  );
});

test('a game can override the headline and the score', () => {
  card({ headline: 'Solved with 2 hints', score: '2 hints' });
  expect(screen.getByText('Solved with 2 hints')).toBeTruthy();
  expect(screen.getByText('2 hints')).toBeTruthy();
  expect(screen.queryByText('3/6')).toBeNull();
  expect(screen.queryByText('Belarus')).toBeNull();
});

test('a game can show no tries', () => {
  card({ showScore: false });
  expect(screen.queryByText('3/6')).toBeNull();
  expect(screen.queryByText(/\/6/)).toBeNull();
});

test('with no answer there is no flag, name or Wikipedia link', () => {
  card({
    answer: undefined,
    headline: 'Crossworld #7',
    guessCount: undefined,
    showScore: false,
  });
  expect(screen.getByRole('heading', { name: 'You won!' })).toBeTruthy();
  expect(screen.getByText('Crossworld #7')).toBeTruthy();
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.queryByRole('link')).toBeNull();
});

test('with no answer and no headline nothing stands in the headline', () => {
  card({ answer: undefined, gameStatus: 'lost', showScore: false });
  expect(screen.getByRole('heading', { name: 'Game over' })).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();
});

test('share comes after the card by default, and before it with shareFirst', () => {
  const order = () => {
    const share = screen.getByText('SHARE');
    const name = screen.getByText('Belarus');
    return share.compareDocumentPosition(name) &
      Node.DOCUMENT_POSITION_FOLLOWING
      ? 'share first'
      : 'card first';
  };
  card({ share: <button>SHARE</button> });
  expect(order()).toBe('card first');
  cleanup();
  card({ share: <button>SHARE</button>, shareFirst: true });
  expect(order()).toBe('share first');
});
