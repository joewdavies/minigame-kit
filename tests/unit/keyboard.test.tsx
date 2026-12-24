// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import type { Language } from '../../src/i18n/types';
import { durations } from '../../src/tokens';
import {
  OnScreenKeyboard,
  type OnScreenKeyboardProps,
} from '../../src/keyboard/OnScreenKeyboard';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

const show = (
  props: Partial<OnScreenKeyboardProps> = {},
  language: Language = 'en',
) => {
  localStorage.setItem('demo-lang', language);
  const on = { onKey: vi.fn(), onBackspace: vi.fn(), onEnter: vi.fn() };
  render(
    <LanguageProvider game="demo">
      <input />
      <OnScreenKeyboard {...on} {...props} />
    </LanguageProvider>,
  );
  return on;
};
const press = (name: string) =>
  userEvent.click(screen.getByRole('button', { name }));
const names = () =>
  screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));

test('types letters and spaces, deletes and enters, and keeps the focus', async () => {
  const on = show();
  const input = screen.getByRole('textbox');
  input.focus();
  await press('L');
  await press('Space');
  await press('Backspace');
  await press('Enter');
  expect(on.onKey.mock.calls).toEqual([['l'], [' ']]);
  expect(on.onBackspace).toHaveBeenCalledOnce();
  expect(on.onEnter).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(input);
});

test('the key for the system keyboard is there only when asked for', async () => {
  show();
  expect(names()).not.toContain('System keyboard');
  cleanup();
  const onSystemKeyboard = vi.fn();
  show({ onSystemKeyboard });
  await press('System keyboard');
  expect(onSystemKeyboard).toHaveBeenCalledOnce();
});

test.each([
  ['en', 'QWERTY', 'Space'],
  ['es', 'QWERTY', 'Espacio'],
  ['fr', 'AZERTY', 'Espace'],
  ['de', 'QWERTZ', 'Leertaste'],
] as const)('%s: a %s layout with every letter once', (lang, layout, space) => {
  show({}, lang);
  const letters = names().filter((name) => name!.length === 1);
  expect(letters.slice(0, 6).join('')).toBe(layout);
  expect(letters.sort().join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  expect(names()).toContain(space);
});

test('vibrates on each key press only with haptics', async () => {
  const vibrate = vi.fn();
  Object.assign(navigator, { vibrate });
  show();
  await press('L');
  expect(vibrate).not.toHaveBeenCalled();
  cleanup();
  show({ haptics: true });
  for (const name of ['L', 'Space', 'Backspace', 'Enter']) await press(name);
  expect(vibrate.mock.calls).toEqual([[10], [10], [10], [10]]);
  // iOS has no vibrate: the key still works.
  Reflect.deleteProperty(navigator, 'vibrate');
  cleanup();
  const on = show({ haptics: true });
  await press('L');
  expect(on.onKey).toHaveBeenCalledOnce();
});

const hidden = () => document.dispatchEvent(new Event('visibilitychange'));

test.each([
  ['release', (key: HTMLElement) => fireEvent.pointerUp(key)],
  ['cancel', (key: HTMLElement) => fireEvent.pointerCancel(key)],
  ['leaving the key', (key: HTMLElement) => fireEvent.pointerLeave(key)],
  ['a hidden tab', hidden],
  ['unmounting', cleanup],
])('backspace repeats while it is held, until %s', (_, end) => {
  vi.useFakeTimers();
  const vibrate = vi.fn();
  Object.assign(navigator, { vibrate });
  const { onBackspace } = show({ haptics: true });
  const key = screen.getByRole('button', { name: 'Backspace' });
  fireEvent.pointerDown(key, { button: 0 });
  expect(onBackspace).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(durations.keyRepeatDelay - 1);
  expect(onBackspace).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1 + 3 * durations.keyRepeat);
  expect(onBackspace).toHaveBeenCalledTimes(4);
  end(key);
  vi.advanceTimersByTime(5000);
  expect(onBackspace).toHaveBeenCalledTimes(4);
  expect(vibrate).toHaveBeenCalledOnce();
  Reflect.deleteProperty(navigator, 'vibrate');
});

test('backspace erases once for a tap and once for a real key', async () => {
  const { onBackspace } = show();
  await press('Backspace');
  expect(onBackspace).toHaveBeenCalledTimes(1);
  screen.getByRole('button', { name: 'Backspace' }).focus();
  await userEvent.keyboard('{Enter}');
  expect(onBackspace).toHaveBeenCalledTimes(2);
  await userEvent.keyboard(' ');
  expect(onBackspace).toHaveBeenCalledTimes(3);
});
