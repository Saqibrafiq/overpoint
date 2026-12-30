// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import proxy from './proxy';

async function visitRoot(acceptLanguage: string) {
  const request = new NextRequest('https://overpoint.test/', {
    headers: { 'accept-language': acceptLanguage },
  });
  return (await proxy(request)).headers.get('location');
}

describe('proxy', () => {
  it.each([
    ['de-DE,de;q=0.9', '/de'],
    ['en-GB', '/en'],
    ['fr-FR', '/en'],
  ])('sends visitors who prefer %s to %s', async (acceptLanguage, path) => {
    expect(await visitRoot(acceptLanguage)).toBe(`https://overpoint.test${path}`);
  });

  it.each(['base64-damaged', 'nonsense'])(
    'still opens pages with the session cookie %s',
    async (value) => {
      const request = new NextRequest('https://overpoint.test/en', {
        headers: { cookie: `sb-test-auth-token=${value}` },
      });
      expect((await proxy(request)).status).toBe(200);
    },
  );
});
