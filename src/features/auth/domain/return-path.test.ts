import { describe, expect, it } from 'vitest';
import { toReturnPath } from './return-path';

describe('toReturnPath', () => {
  it.each(['/', '/en/match/12?ball=3', '/de/clubs'])('keeps %s', (path) => {
    expect(toReturnPath(path)).toBe(path);
  });

  it.each([
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    '/\t/evil.com',
    '/.//evil.com',
    'javascript:alert(1)',
    'en',
    '',
    undefined,
    ['/en'],
  ])('replaces %s with the home page', (value) => {
    expect(toReturnPath(value)).toBe('/');
  });
});
