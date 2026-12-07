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
import { CountryPicker } from '../../src/picker/CountryPicker';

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
    const input = screen.getByRole('textbox', { name: 'Country' });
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
