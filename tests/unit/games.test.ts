import { describe, expect, it } from 'vitest';
import {
  bundledGames,
  otherGames,
  parseGames,
  progressFor,
} from '../../src/games/list';

const DAY = '2026-12-20';
const store = (values: Record<string, string>) => ({
  getItem: (key: string) => values[key] ?? null,
});
const trainle = bundledGames.find((game) => game.id === 'trainle')!;

describe('progress of another game', () => {
  it('is new until a guess is made', () => {
    expect(progressFor(trainle, DAY, store({}))).toEqual({ state: 'new' });
    const opened = {
      [`trainle:daily:${DAY}:state`]: '{"guessCount":0}',
    };
    expect(progressFor(trainle, DAY, store(opened))).toEqual({ state: 'new' });
  });

  it('is started, then done with its result', () => {
    const state = { [`trainle:daily:${DAY}:state`]: '{"guessCount":3}' };
    expect(progressFor(trainle, DAY, store(state))).toEqual({
      state: 'started',
    });
    const won = { ...state, [`trainle:daily:${DAY}:finished`]: 'won' };
    expect(progressFor(trainle, DAY, store(won))).toEqual({
      state: 'done',
      won: true,
      guessCount: 3,
    });
  });

  it("ignores other days' games and damaged data", () => {
    const old = { 'trainle:daily:2026-12-19:finished': 'won' };
    expect(progressFor(trainle, DAY, store(old))).toEqual({ state: 'new' });
    const damaged = { [`trainle:daily:${DAY}:state`]: '{' };
    expect(progressFor(trainle, DAY, store(damaged))).toEqual({
      state: 'new',
    });
  });
});

describe('the list', () => {
  const ids = (day: string, values = {}, current = 'gallery') =>
    otherGames(bundledGames, current, day, store(values)).map(
      ({ game }) => game.id,
    );

  it('hides the current game and those not yet launched', () => {
    expect(ids(DAY, {}, 'statle')).toEqual(['trainle', 'peakle', 'crossworld']);
    expect(ids('2026-12-06')).toEqual(['statle']);
    expect(ids('2026-12-24', {}, 'hople')).not.toContain('hople');
    expect(ids('2026-12-24')).toContain('hople');
  });

  it('puts games not yet played first', () => {
    expect(ids(DAY, { [`statle:daily:${DAY}:finished`]: 'lost' })).toEqual([
      'trainle',
      'peakle',
      'crossworld',
      'statle',
    ]);
  });

  it('reads games.json, leaving out broken or unsafe entries', () => {
    const unsafe = { ...trainle, url: 'javascript:alert(1)' };
    const elsewhere = { ...trainle, url: '//example.org/' };
    const listed = { ...trainle, icon: '/images/minigames/trainle.png' };
    expect(parseGames({ games: [listed, unsafe, elsewhere, {}] })).toEqual([
      listed,
    ]);
    expect(parseGames({ games: [] })).toBeNull();
    expect(parseGames('<!doctype html>')).toBeNull();
  });
});
