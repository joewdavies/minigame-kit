// @vitest-environment jsdom
import { MantineProvider } from '@mantine/core';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { GameConfigContext, type GameConfig } from '../../src/game/config';
import { LanguageProvider } from '../../src/i18n/LanguageProvider';
import { createHistoryService } from '../../src/logic/history';
import { ResultShare } from '../../src/share/ResultShare';
import { attemptLine, buildShareText } from '../../src/share/shareText';

const shared = vi.hoisted(() => ({ text: '' }));
vi.mock('../../src/share/ShareButton', () => ({
  ShareButton: ({ text }: { text: string }) => {
    shared.text = text;
    return null;
  },
}));

beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
});
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const base = {
  name: 'Demo',
  puzzle: 64,
  guessCount: 2,
  maxGuesses: 6,
  streakLabel: 'Current Win Streak',
  streak: 3,
  lines: ['🟩⬜'],
  url: 'https://example.org',
};

test('by default the first line has the tries, and the percent if given', () => {
  expect(buildShareText(base).split('\n')[0]).toBe('Demo #64 2/6');
  expect(buildShareText({ ...base, percent: 80 }).split('\n')[0]).toBe(
    'Demo #64 2/6 (80%)',
  );
  expect(buildShareText({ ...base, guessCount: 0 }).split('\n')[0]).toBe(
    'Demo #64 1/6',
  );
});

test('a custom first line replaces the first line and nothing else', () => {
  const text = buildShareText({ ...base, firstLine: 'Demo #64 · 💡 Hints: 2' });
  expect(text).toBe(
    [
      'Demo #64 · 💡 Hints: 2',
      '🔥 Current Win Streak: 3',
      '🟩⬜',
      '',
      'https://example.org',
    ].join('\n'),
  );
});

test('without a count or maximum there is no tries token', () => {
  expect(
    buildShareText({ ...base, guessCount: undefined }).split('\n')[0],
  ).toBe('Demo #64');
  expect(
    buildShareText({ ...base, maxGuesses: undefined }).split('\n')[0],
  ).toBe('Demo #64');
});

const config = {
  id: 'demo',
  name: 'Demo',
  maxGuesses: 6,
  firstPuzzle: '2026-01-01',
  url: 'https://example.org',
} as GameConfig;
const history = createHistoryService('demo', 'Demo');
const show = (props: Partial<Parameters<typeof ResultShare>[0]> = {}) => {
  history.upsert(
    history.buildRecord({
      date: '2026-01-05',
      countryCode: 'FR',
      countryName: 'France',
      result: 'won',
      guesses: ['Spain', 'France'],
    }),
  );
  render(
    <MantineProvider>
      <LanguageProvider game="demo">
        <GameConfigContext.Provider value={config}>
          <ResultShare
            history={history}
            measure={(guess) => ({
              proximity: guess === 'France' ? 100 : 40,
              direction: 'N',
            })}
            {...props}
          />
        </GameConfigContext.Provider>
      </LanguageProvider>
    </MantineProvider>,
  );
  return shared.text.split('\n');
};

test('by default ResultShare measures each guess and shows the tries', () => {
  const lines = show();
  expect(lines[0]).toBe('Demo #5 2/6 (100%)');
  expect(lines.slice(2, 4)).toEqual([
    attemptLine(40, '⬆️', false),
    attemptLine(100, '⬆️', true),
  ]);
});

test('ResultShare takes pre-built lines and a custom first line', () => {
  const measure = vi.fn();
  const lines = show({
    measure,
    lines: ['🟩🟨', '🟩🟩'],
    firstLine: 'Demo #5 · 💡 Hints: 1',
  });
  expect(lines).toEqual([
    'Demo #5 · 💡 Hints: 1',
    '🔥 Current Win Streak: 0',
    '🟩🟨',
    '🟩🟩',
    '',
    'https://example.org',
  ]);
  expect(measure).not.toHaveBeenCalled();
});

test('ResultShare can leave the tries out, and needs no measure with lines', () => {
  const lines = show({
    measure: undefined,
    lines: ['🟩'],
    showTries: false,
  });
  expect(lines[0]).toBe('Demo #5 (100%)');
  expect(lines).toContain('🟩');
});
