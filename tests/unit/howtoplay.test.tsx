// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import type { GuessView } from '../../src/guesses/GuessRow';
import { HowToPlay } from '../../src/header/HowToPlay';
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

const guess = (name: string, correct = false): GuessView => ({
  name,
  distanceKm: 1200,
  proximity: 60,
  direction: 'NE',
  correct,
});
const examples: [GuessView, GuessView, GuessView] = [
  guess('Chad'),
  guess('Niger'),
  guess('Mali', true),
];
const wrap = (node: React.ReactNode) =>
  render(
    <MantineProvider>
      <LanguageProvider game="demo">{node}</LanguageProvider>
    </MantineProvider>,
  );

test('by default the intro is followed by the guess examples', () => {
  wrap(<HowToPlay intro={['Find the country.']} examples={examples} />);
  expect(screen.getByText('How to play')).toBeTruthy();
  expect(screen.getByText('Find the country.')).toBeTruthy();
  expect(screen.getByText('Examples:')).toBeTruthy();
  expect(screen.getByText(/Your guess/)).toBeTruthy();
  expect(screen.getByText(/Next guess,/)).toBeTruthy();
});

test('a custom body replaces the examples', () => {
  wrap(
    <HowToPlay intro={['Fill the grid.']}>
      <p>Tap a cell, then type.</p>
    </HowToPlay>,
  );
  expect(screen.getByText('How to play')).toBeTruthy();
  expect(screen.getByText('Fill the grid.')).toBeTruthy();
  expect(screen.getByText('Tap a cell, then type.')).toBeTruthy();
  expect(screen.queryByText('Examples:')).toBeNull();
  expect(screen.queryByText(/Your guess/)).toBeNull();
});

test('a custom body wins when examples are given too', () => {
  wrap(
    <HowToPlay intro={['Fill the grid.']} examples={examples}>
      <p>Custom.</p>
    </HowToPlay>,
  );
  expect(screen.getByText('Custom.')).toBeTruthy();
  expect(screen.queryByText('Examples:')).toBeNull();
});
