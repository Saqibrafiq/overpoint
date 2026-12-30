// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { summary } from '../testing/summaries';

const readFile = vi.hoisted(() => vi.fn<() => Promise<string>>());
vi.mock('node:fs/promises', () => ({ default: { readFile }, readFile }));
vi.mock('next/cache', () => ({ cacheLife: vi.fn() }));
const reportError = vi.hoisted(() => vi.fn(() => 'ref'));
vi.mock('@/shared/lib/report', () => ({ reportError }));

const matches = [
  summary({ id: '1144530', competition: 'Asia Cup' }),
  ...Array.from({ length: 24 }, (_, index) => summary({ id: `m${String(index)}` })),
];
const index = JSON.stringify({ version: 1, snapshot: '2026-12-21', matches });

async function load() {
  vi.resetModules();
  return { ...(await import('./queries')), ...(await import('./responses')) };
}

describe('match data on the server', () => {
  beforeEach(() => {
    readFile.mockReset().mockResolvedValue(index);
  });

  it('gives the open pages, the total and a spelling suggestion', async () => {
    const { getMatches } = await load();
    const { emptyQuery } = await import('../domain/query');
    expect((await getMatches(emptyQuery)).matches).toHaveLength(20);
    expect((await getMatches({ ...emptyQuery, pages: 2 })).matches).toHaveLength(25);
    expect(await getMatches({ ...emptyQuery, q: 'pakistn' })).toMatchObject({
      total: 0,
      suggestion: 'Pakistan',
      seasons: ['2024'],
    });
    expect(readFile).toHaveBeenCalledOnce();
  });

  it('finds single and featured matches', async () => {
    const { getMatch, getFeaturedMatches } = await load();
    expect(await getMatch('m3')).toMatchObject({ id: 'm3' });
    expect(await getMatch('nope')).toBeNull();
    expect(await getFeaturedMatches()).toEqual([{ match: matches[0], tag: 'superOver' }]);
  });

  it('answers a search with the first matches', async () => {
    const { searchResponse } = await load();
    const response = await searchResponse(' india ');
    const body = (await response.json()) as { matches: unknown[]; total: number };
    expect(body.matches).toHaveLength(8);
    expect(body.total).toBe(25);
  });

  it.each([null, '  ', 'x'.repeat(81)])('refuses the search %j', async (q) => {
    const { searchResponse } = await load();
    expect((await searchResponse(q)).status).toBe(400);
  });

  it('lists competitions, the largest first', async () => {
    const { competitionsResponse } = await load();
    expect(await (await competitionsResponse()).json()).toEqual(['World Cup', 'Asia Cup']);
  });

  it('reports a missing file, and works again once it is there', async () => {
    readFile.mockRejectedValueOnce(new Error('ENOENT'));
    const { competitionsResponse } = await load();
    expect((await competitionsResponse()).status).toBe(503);
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), { feature: 'match-browser' });
    expect((await competitionsResponse()).status).toBe(200);
  });

  it('describes a missing file as unavailable', async () => {
    readFile.mockRejectedValue(new Error('ENOENT'));
    const { getCompetitions } = await load();
    await expect(getCompetitions()).rejects.toMatchObject({
      name: AppError.name,
      kind: 'unavailable',
    });
  });
});
