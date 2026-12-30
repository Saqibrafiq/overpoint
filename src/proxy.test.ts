// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import proxy from './proxy';

function visitRoot(acceptLanguage: string) {
  const request = new NextRequest('https://overpoint.test/', {
    headers: { 'accept-language': acceptLanguage },
  });
  return proxy(request).headers.get('location');
}

describe('proxy', () => {
  it.each([
    ['de-DE,de;q=0.9', '/de'],
    ['en-GB', '/en'],
    ['fr-FR', '/en'],
  ])('sends visitors who prefer %s to %s', (acceptLanguage, path) => {
    expect(visitRoot(acceptLanguage)).toBe(`https://overpoint.test${path}`);
  });
});
