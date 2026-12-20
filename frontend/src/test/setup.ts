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
