import { readFile } from 'node:fs/promises';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { matchFile } from '../testing/match';
import { loadMatch } from './load-match';

vi.mock('node:fs/promises');
vi.mock('next/cache', () => ({ cacheLife: vi.fn() }));

const read = vi.mocked(readFile);

describe('loadMatch', () => {
  beforeEach(() => {
    read.mockReset();
  });

  it('reads the generated file of the match', async () => {
    read.mockResolvedValue(JSON.stringify(matchFile()));
    await expect(loadMatch('42')).resolves.toEqual(matchFile());
    expect(read).toHaveBeenCalledWith(expect.stringMatching(/matches.42\.json$/), 'utf8');
  });

  it.each([
    ['is missing', () => read.mockRejectedValue(new Error('ENOENT'))],
    ['is damaged', () => read.mockResolvedValue('{')],
    ['has another version', () => read.mockResolvedValue(JSON.stringify({ version: 2 }))],
  ])('fails in a way that can be retried if the file %s', async (_case, prepare) => {
    prepare();
    await expect(loadMatch('42')).rejects.toMatchObject({
      kind: 'unavailable',
      options: { retryable: true, context: { matchId: '42' } },
    });
  });
});
