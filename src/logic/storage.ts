/**
 * Every game reads and writes localStorage as it starts. Where the browser
 * blocks it (strict privacy settings, some in-app browsers) or it is full, that
 * threw and left a blank page. The game now goes on, without saving.
 * Importing the kit is enough: index.ts imports this first.
 */
export function guardStorage(win: Window & typeof globalThis = window) {
  try {
    win.localStorage.getItem('');
  } catch {
    Object.defineProperty(win, 'localStorage', {
      configurable: true,
      value: memoryStorage(),
    });
    return;
  }
  const store = win.localStorage;
  const proto = win.Storage.prototype;
  const setItem = proto.setItem;
  proto.setItem = function (key: string, value: string) {
    try {
      setItem.call(this, key, value);
    } catch (error) {
      if (this !== store) throw error;
      console.warn(`Not saved: ${key}`);
    }
  };
}

/** Kept until the page closes. */
function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    key: (i) => [...items.keys()][i] ?? null,
    getItem: (key) => items.get(String(key)) ?? null,
    setItem: (key, value) => void items.set(String(key), String(value)),
    removeItem: (key) => void items.delete(String(key)),
    clear: () => items.clear(),
  };
}

if (typeof window !== 'undefined') guardStorage();
