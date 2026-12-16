// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import { createHistoryService } from '../../src/logic/history';

beforeEach(() => localStorage.clear());

describe('a record with a country (the default)', () => {
  test('has exactly the fields it always had', () => {
    const history = createHistoryService('demo', 'Demo');
    const record = history.buildRecord({
      date: '2026-01-05',
      countryCode: 'FR',
      countryName: 'France',
      result: 'won',
      guesses: ['Spain', 'France'],
      finishedAt: 5,
    });
    expect(record).toEqual({
      date: '2026-01-05',
      countryCode: 'FR',
      countryName: 'France',
      result: 'won',
      guesses: ['Spain', 'France'],
      guessCount: 2,
      finishedAt: 5,
    });
    expect('score' in record).toBe(false);
    expect('detail' in record).toBe(false);
  });

  test('is still refused in a backup without a country', () => {
    const history = createHistoryService('demo', 'Demo');
    const bad = {
      date: '2026-01-05',
      countryCode: '',
      countryName: '',
      result: 'won',
      guesses: [],
      guessCount: 0,
      finishedAt: 1,
    };
    const raw = JSON.stringify({
      format: 'demo-history',
      version: 1,
      games: [bad],
    });
    expect(() => history.parseBackup(raw)).toThrow();
  });
});

describe('a record with a score and no country', () => {
  const build = () => {
    const history = createHistoryService('grid', 'Grid');
    return {
      history,
      record: history.buildRecord({
        date: '2026-02-03',
        result: 'won',
        score: 2,
        detail: 'Puzzle 7',
        finishedAt: 9,
      }),
    };
  };

  test('needs no country, guesses or count', () => {
    const { record } = build();
    expect(record).toMatchObject({
      countryCode: '',
      countryName: '',
      guesses: [],
      guessCount: 0,
      score: 2,
      detail: 'Puzzle 7',
    });
  });

  test('is stored, and survives a backup and a restore', () => {
    const { history, record } = build();
    history.upsert(record);
    const games = history.parseBackup(history.exportBackup());
    expect(games).toEqual([record]);
    history.replaceHistory(games);
    expect(history.getAll()).toEqual([record]);
  });

  test('is told apart from a record with another score', () => {
    const { history, record } = build();
    history.upsert(record);
    history.upsert(record);
    expect(history.getAll()).toHaveLength(1);
    history.upsert({ ...record, score: 4, finishedAt: 10 });
    expect(history.getAll()).toHaveLength(2);
  });

  test('is refused when the score or detail is not valid', () => {
    const { history, record } = build();
    const parse = (game: object) =>
      history.parseBackup(
        JSON.stringify({
          format: 'grid-history',
          version: 1,
          games: [game],
        }),
      );
    expect(parse(record)).toHaveLength(1);
    expect(() => parse({ ...record, score: 'two' })).toThrow();
    expect(() => parse({ ...record, score: Infinity })).toThrow();
    expect(() => parse({ ...record, detail: 'x'.repeat(201) })).toThrow();
    expect(() => parse({ ...record, detail: 4 })).toThrow();
  });

  test('counts in the played, wins and streak figures', () => {
    const { history, record } = build();
    history.upsert(record);
    const stats = history.getUserStats(6);
    expect(stats).toMatchObject({ played: 1, wins: 1, currentStreak: 1 });
  });
});

describe('streaks', () => {
  test('are games won in a row: missed days do not end them, a loss does', () => {
    const history = createHistoryService('demo', 'Demo');
    const record = history.buildRecord({
      date: '2025-01-01',
      result: 'won',
      score: 1,
    });
    const on = (date: string, result: 'won' | 'lost') =>
      history.upsert({ ...record, date, result });
    on('2025-01-01', 'won');
    on('2025-01-05', 'won');
    on('2025-03-20', 'won');
    expect(history.getUserStats(6)).toMatchObject({
      currentStreak: 3,
      maxStreak: 3,
    });
    on('2025-03-25', 'lost');
    on('2025-04-02', 'won');
    expect(history.getUserStats(6)).toMatchObject({
      currentStreak: 1,
      maxStreak: 3,
    });
  });
});
