import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from './msw/server';

const noop = () => undefined;

// Browser features that jsdom lacks and Radix and cmdk need.
if (typeof window !== 'undefined') {
  window.ResizeObserver = class {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  };
  Element.prototype.scrollIntoView = noop;
}

beforeAll(() => {
  // Tests never reach the real network: every request needs a handler.
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
