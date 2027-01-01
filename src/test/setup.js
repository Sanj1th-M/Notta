import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

if (!globalThis.crypto) {
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: {} });
}

if (typeof globalThis.crypto.randomUUID !== 'function') {
  let fallbackUuidCounter = 0;
  Object.defineProperty(globalThis.crypto, 'randomUUID', {
    configurable: true,
    value: () => {
      fallbackUuidCounter += 1;
      return `00000000-0000-4000-8000-${fallbackUuidCounter.toString(16).padStart(12, '0')}`;
    },
  });
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.className = '';
  document.body.className = '';
  vi.restoreAllMocks();
});
