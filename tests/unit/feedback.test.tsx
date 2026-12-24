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

function Picker({
  onGuess,
  onScreenKeyboard,
}: {
  onGuess: (name: string) => void;
  onScreenKeyboard?: boolean;
}) {
  const [value, setValue] = useState('');
  return (
    <CountryPicker
      countries={countries}
      value={value}
      setValue={setValue}
      guesses={[]}
      onGuess={onGuess}
      onScreenKeyboard={onScreenKeyboard}
    />
  );
}

const keys = () => screen.queryByRole('group', { name: 'Keyboard' });

test.each([
  ['a touch screen without the option', true, undefined],
  ['a computer with the option', false, true],
] as const)('no keyboard of ours on %s', async (_, coarse, option) => {
  touch = coarse;
  render(wrap(<Picker onGuess={() => {}} onScreenKeyboard={option} />));
  const input = screen.getByRole('combobox', { name: 'Country' });
  await userEvent.click(input);
  expect(keys()).toBeNull();
  expect(input.getAttribute('inputmode')).toBeNull();
});

test('our keyboard types at the caret, guesses and closes', async () => {
  touch = true;
  const onGuess = vi.fn();
  render(wrap(<Picker onGuess={onGuess} onScreenKeyboard />));
  const input = screen.getByRole<HTMLInputElement>('combobox', {
    name: 'Country',
  });
  const press = async (...names: string[]) => {
    for (const name of names)
      await userEvent.click(screen.getByRole('button', { name }));
  };
  expect(keys()).toBeNull();
  await userEvent.click(input);
  expect(input.inputMode).toBe('none');
  await press('P', 'R', 'U', 'X', 'Backspace');
  input.setSelectionRange(1, 1);
  await press('E');
  expect(input.value).toBe('peru');
  expect(input.selectionStart).toBe(2);
  expect(screen.getByRole('option', { name: 'Peru' })).toBeTruthy();
  // Not a country yet: the keyboard stays.
  await press('X', 'Guess');
  expect(onGuess).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(input);
  await press('Backspace', 'Enter');
  expect(onGuess).toHaveBeenCalledWith('Peru');
  expect(keys()).toBeNull();
});

const suggestions = async (typed: string, option: boolean) => {
  touch = true;
  render(wrap(<Picker onGuess={() => {}} onScreenKeyboard={option} />));
  await userEvent.type(
    screen.getByRole('combobox', { name: 'Country' }),
    typed,
  );
  return screen.getAllByRole('option').map((option) => option.textContent);
};

test.each([
  ['ger', ['Germany', 'Algeria', 'Niger', 'Nigeria']],
  ['fra', ['France']],
  // The start of the name, then of a word in it.
  ['gui', ['Guinea', 'Guinea-Bissau', 'Equatorial Guinea', 'Papua New Guinea']],
  ['uk', ['United Kingdom', 'Ukraine']],
])('with our keyboard "%s" suggests the best first', async (typed, first) => {
  const all = await suggestions(typed, true);
  expect(all.slice(0, first.length)).toEqual(first);
  cleanup();
  // The same countries, only in another order.
  expect((await suggestions(typed, false)).sort()).toEqual(all.sort());
});

test('without our keyboard the order of the suggestions is unchanged', async () => {
  const all = await suggestions('ger', false);
  expect(all[0]).toBe('Algeria');
  expect(all.indexOf('Germany')).toBeGreaterThan(1);
});

test('accents are not needed on our keyboard', async () => {
  touch = true;
  const onGuess = vi.fn();
  render(wrap(<Picker onGuess={onGuess} onScreenKeyboard />));
  await userEvent.click(screen.getByRole('combobox', { name: 'Country' }));
  for (const key of 'COTE DIVOIRE')
    await userEvent.click(
      screen.getByRole('button', { name: key === ' ' ? 'Space' : key }),
    );
  await userEvent.click(screen.getByRole('button', { name: 'Enter' }));
  expect(onGuess).toHaveBeenCalledWith('Côte d’Ivoire');
});

test("the phone's own keyboard can be asked for until the focus is lost", async () => {
  touch = true;
  render(wrap(<Picker onGuess={() => {}} onScreenKeyboard />));
  const input = screen.getByRole<HTMLInputElement>('combobox', {
    name: 'Country',
  });
  await userEvent.click(input);
  await userEvent.click(
    screen.getByRole('button', { name: 'System keyboard' }),
  );
  expect(document.activeElement).toBe(input);
  expect(input.inputMode).toBe('text');
  expect(keys()).toBeNull();
  act(() => input.blur());
  act(() => input.focus());
  expect(input.inputMode).toBe('none');
  expect(keys()).toBeTruthy();
});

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
