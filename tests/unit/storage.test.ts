// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHistoryService } from '../../src/logic/history';
import { guardStorage } from '../../src/logic/storage';

const real = Object.getOwnPropertyDescriptor(window, 'localStorage')!;
const setItem = Storage.prototype.setItem;
beforeEach(() => localStorage.clear());
afterEach(() => {
  Object.defineProperty(window, 'localStorage', real);
  Storage.prototype.setItem = setItem;
  vi.restoreAllMocks();
});

it.each<[string, () => Storage]>([
  [
    'blocked',
    () => {
      throw new DOMException('denied', 'SecurityError');
    },
  ],
  ['missing', () => null as unknown as Storage],
])('keeps to memory when storage is %s', (_, get) => {
  Object.defineProperty(window, 'localStorage', { configurable: true, get });
  guardStorage();
  localStorage.setItem('a', '1');
  expect(localStorage.getItem('a')).toBe('1');
  expect([localStorage.length, localStorage.key(0)]).toEqual([1, 'a']);
  localStorage.removeItem('a');
  expect(localStorage.getItem('a')).toBeNull();
});

it('goes on without saving when storage is full', () => {
  localStorage.setItem('kept', '1');
  Storage.prototype.setItem = () => {
    throw new DOMException('full', 'QuotaExceededError');
  };
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  guardStorage();
  expect(() => localStorage.setItem('a', '1')).not.toThrow();
  expect(warn).toHaveBeenCalledWith('Not saved: a');
  expect(localStorage.getItem('kept')).toBe('1');
  expect(() => sessionStorage.setItem('a', '1')).toThrow('full');
});

it('leaves working storage as it is', () => {
  guardStorage();
  localStorage.setItem('a', '1');
  expect(localStorage.getItem('a')).toBe('1');
});

it('leaves out damaged history entries', () => {
  const good = { date: '2026-12-23', result: 'won', finishedAt: 1 };
  localStorage.setItem(
    'testHistory.v1',
    JSON.stringify({ v: 1, items: [null, 5, {}, good] }),
  );
  expect(createHistoryService('test', 'Test').getAll()).toEqual([good]);
});

it('keeps the old history when full storage has no room for the new', () => {
  const old = [{ date: '2026-12-23', result: 'won', finishedAt: 1 }];
  localStorage.setItem('testHistory', JSON.stringify(old));
  Storage.prototype.setItem = () => {
    throw new DOMException('full', 'QuotaExceededError');
  };
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  guardStorage();
  expect(createHistoryService('test', 'Test').getAll()).toEqual(old);
  expect(localStorage.getItem('testHistory')).toBe(JSON.stringify(old));
});
