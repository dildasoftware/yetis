import '@testing-library/jest-dom/vitest';

// Node undici Request rejects jsdom's AbortSignal instance inside react-router navigation.
if (typeof globalThis.Request === 'function' && typeof globalThis.AbortController === 'function') {
  try {
    new globalThis.Request('http://localhost/', { signal: new globalThis.AbortController().signal });
  } catch {
    const NativeRequest = globalThis.Request;
    globalThis.Request = class PatchedRequest extends NativeRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        if (init?.signal) {
          const rest = { ...init };
          delete rest.signal;
          super(input, rest);
        } else {
          super(input, init);
        }
      }
    };
  }
}

// Node 25+ defines a global localStorage stub without --localstorage-file, which leaves it undefined under jsdom.
if (
  typeof globalThis.localStorage === 'undefined' ||
  typeof globalThis.localStorage.clear !== 'function'
) {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(String(key)) ?? null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(String(key));
    },
    setItem(key: string, value: string) {
      store.set(String(key), String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryStorage,
    configurable: true,
    writable: true,
  });
}
