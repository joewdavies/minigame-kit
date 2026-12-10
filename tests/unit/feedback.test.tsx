// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { announce, Announcer } from '../../src/a11y/announce';
import { countries } from '../../src/countries/countries';
import { GuessList } from '../../src/guesses/GuessList';
import type { GuessView } from '../../src/guesses/GuessRow';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import { COUNTRY_ALIASES } from '../../src/picker/aliases';
import { CountryPicker } from '../../src/picker/CountryPicker';
import { normalize } from '../../src/picker/filter';
import { durations } from '../../src/tokens';

let touch = false;

beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: touch && query === '(pointer: coarse)',
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }) as unknown as MediaQueryList;
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.HTMLElement.prototype.scrollIntoView = () => {};
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wrap = (children: React.ReactNode) => (
  <MantineProvider>
    <LanguageProvider game="test">{children}</LanguageProvider>
  </MantineProvider>
);

const view: GuessView = {
  name: 'Chad',
  distanceKm: 100,
  proximity: 90,
  direction: 'NE',
  correct: false,
};

test('a new guess is never shown before its reveal', async () => {
  const list = (slots: (GuessView | null)[], guessCount: number) =>
    wrap(
      <GuessList
        slots={slots}
        guessCount={guessCount}
        gameStatus="playing"
        endRevealDone={false}
      />,
    );
  const { container, rerender } = render(list([null, null], 0));
  // Anything added to the page at any moment, however briefly.
  const added: Element[] = [];
  new MutationObserver((records) =>
    records.forEach((record) =>
      record.addedNodes.forEach(
        (node) => node instanceof Element && added.push(node),
      ),
    ),
  ).observe(container, { childList: true, subtree: true });

  rerender(list([view, null], 1));
  await act(async () => {});

  expect(
    added.some(
      (node) =>
        node.matches('.guess-row') || node.querySelector('.guess-row') !== null,
    ),
  ).toBe(false);
});

test('the direction is an icon with a name, not an emoji', () => {
  render(
    wrap(<GuessList slots={[view]} guessCount={0} gameStatus="playing" />),
  );
  expect(screen.getByRole('img', { name: 'north-east' }).tagName).toBe('svg');
});

function Picker({ onGuess }: { onGuess: (name: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <CountryPicker
      countries={countries}
      value={value}
      setValue={setValue}
      guesses={[]}
      onGuess={onGuess}
    />
  );
}

for (const [device, coarse] of [
  ['a touch screen', true],
  ['a computer', false],
] as const) {
  test(`after a guess on ${device} the input ${coarse ? 'loses' : 'keeps'} focus`, async () => {
    touch = coarse;
    const onGuess = vi.fn();
    render(wrap(<Picker onGuess={onGuess} />));
    const input = screen.getByRole('combobox', { name: 'Country' });
    await userEvent.type(input, 'Chad{Enter}');
    expect(onGuess).toHaveBeenCalledWith('Chad');
    expect(document.activeElement === input).toBe(!coarse);
  });
}

test('messages close together are announced as one', () => {
  vi.useFakeTimers();
  render(wrap(<Announcer />));
  act(() => {
    announce('One.');
    announce('Two.');
    vi.runAllTimers();
  });
  expect(screen.getByRole('status').textContent).toBe('One. Two.');
});

for (const [typed, name] of [
  ['UK', 'United Kingdom'],
  ['usa', 'United States'],
  ['Holland', 'Netherlands'],
  ['Ivory Coast', 'Côte d’Ivoire'],
  ['Niger', 'Niger'],
] as const) {
  test(`typing "${typed}" guesses ${name}`, async () => {
    const onGuess = vi.fn();
    render(wrap(<Picker onGuess={onGuess} />));
    await userEvent.type(
      screen.getByRole('combobox', { name: 'Country' }),
      `${typed}{Enter}`,
    );
    expect(onGuess).toHaveBeenCalledWith(name);
  });
}

test('every alias belongs to a listed country and to only one', () => {
  const names = new Set(countries.map((country) => country.name));
  for (const name of Object.keys(COUNTRY_ALIASES))
    expect(names).toContain(name);
  const all = [...names, ...Object.values(COUNTRY_ALIASES).flat()].map(
    normalize,
  );
  expect(new Set(all).size).toBe(all.length);
});

test('a guess is announced once its reveal ends', () => {
  vi.useFakeTimers();
  const list = (slots: (GuessView | null)[], guessCount: number) =>
    wrap(
      <>
        <Announcer />
        <GuessList
          slots={slots}
          guessCount={guessCount}
          gameStatus="playing"
          endRevealDone={false}
        />
      </>,
    );
  const { rerender } = render(list([null], 0));
  rerender(list([view], 1));
  expect(screen.getByRole('status').textContent).toBe('');
  act(() => void vi.advanceTimersByTime(durations.reveal * 2));
  expect(screen.getByRole('status').textContent).toBe(
    'Chad, 100 km, north-east, 90%.',
  );
});

test('directionOnly shows the direction without distance or proximity', () => {
  render(
    wrap(
      <GuessList
        slots={[view]}
        guessCount={0}
        gameStatus="playing"
        directionOnly
      />,
    ),
  );
  expect(screen.getByRole('img', { name: 'north-east' })).toBeTruthy();
  expect(screen.queryByText(/km/)).toBeNull();
  expect(screen.queryByText(/%/)).toBeNull();
  expect(screen.queryByText('Distance')).toBeNull();
  expect(screen.queryByText('Proximity')).toBeNull();
});

test('by default a guess still shows distance and proximity', () => {
  render(
    wrap(<GuessList slots={[view]} guessCount={0} gameStatus="playing" />),
  );
  expect(screen.getByText('Distance')).toBeTruthy();
  expect(screen.getByText('Proximity')).toBeTruthy();
  expect(screen.getByText(/90%/)).toBeTruthy();
});
