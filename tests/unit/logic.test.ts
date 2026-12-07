// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import {
  daysSince,
  msUntilLocalReset,
  puzzleNumberFor,
  todayKeyLocal,
} from '../../src/logic/daily';
import { createHistoryService } from '../../src/logic/history';
import { seeded } from '../../src/logic/rng';
import { fuzzyCountryFilter } from '../../src/picker/filter';
import { attemptLine, buildShareText } from '../../src/share/shareText';

beforeEach(() => localStorage.clear());

describe('the daily puzzle', () => {
  test('days are local calendar days', () => {
    expect(todayKeyLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(daysSince('2026-01-01', new Date(2026, 0, 5, 1))).toBe(4);
    expect(msUntilLocalReset(new Date(2026, 5, 1, 23, 0))).toBe(3_600_000);
  });

  test('puzzles are numbered from the first, which is 1', () => {
    expect(puzzleNumberFor('2025-11-03', '2025-11-03')).toBe(1);
    expect(puzzleNumberFor('2025-11-03', '2026-12-07')).toBe(400);
    expect(puzzleNumberFor('2026-12-07', '2026-12-06')).toBe(1);
  });

  test('a seed always gives the same number from 0 to 1', () => {
    expect(seeded('2026-01-05')).toBe(seeded('2026-01-05'));
    expect(seeded('2026-01-05')).not.toBe(seeded('2026-01-06'));
    expect(seeded('x')).toBeGreaterThanOrEqual(0);
    expect(seeded('x')).toBeLessThan(1);
  });
});

describe('history', () => {
  test('is stored under the shared key, once per game', () => {
    const history = createHistoryService('demo', 'Demo');
    const game = history.buildRecord({
      date: '2026-01-05',
      countryCode: 'FR',
      countryName: 'France',
      result: 'won',
      guesses: ['France'],
    });
    history.upsert(game);
    history.upsert(game);
    expect(history.getAll()).toHaveLength(1);
    expect(localStorage.getItem('demoHistory.v1')).toContain('"v":1');
  });
});

test('the share text', () => {
  expect(
    buildShareText({
      name: 'Demo',
      puzzle: 64,
      guessCount: 2,
      maxGuesses: 6,
      percent: 100,
      streakLabel: 'Current Win Streak',
      streak: 3,
      lines: [attemptLine(40, '⬆', false), attemptLine(100, undefined, true)],
      url: 'https://example.org',
    }),
  ).toBe(
    [
      'Demo #64 2/6 (100%)',
      '🔥 Current Win Streak: 3',
      '🟩🟩⬜⬜⬜⬆',
      '🟩🟩🟩🟩🟩🎉',
      '',
      'https://example.org',
    ].join('\n'),
  );
});

test('the picker matches without accents and by alias', () => {
  const options = [
    { value: 'Côte d’Ivoire', keywords: '' },
    { value: 'Türkiye', keywords: 'turkiye turkey' },
  ];
  const find = (search: string) =>
    fuzzyCountryFilter({ options, search, limit: 10 }).map(
      (o: { value: string }) => o.value,
    );
  expect(find('cote')).toEqual(['Côte d’Ivoire']);
  expect(find('turkey')).toEqual(['Türkiye']);
});
