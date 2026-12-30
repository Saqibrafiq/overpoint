import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from './server';

describe('mock server', () => {
  it('answers requests that have a handler', async () => {
    const url = 'https://api.overpoint.test/matches';
    server.use(http.get(url, () => HttpResponse.json({ matches: 3 })));

    const response = await fetch(url);

    await expect(response.json()).resolves.toEqual({ matches: 3 });
  });

  it('blocks requests without a handler, even when the server is reachable', async () => {
    let hits = 0;
    const live = createServer((_request, response) => {
      hits += 1;
      response.end('real response');
    });
    await new Promise<void>((resolve) => live.listen(0, '127.0.0.1', resolve));
    const { port } = live.address() as AddressInfo;

    try {
      await expect(fetch(`http://127.0.0.1:${String(port)}/`)).rejects.toThrow();
      expect(hits).toBe(0);
    } finally {
      live.close();
    }
  });
});
