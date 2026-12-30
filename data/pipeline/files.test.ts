// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { server } from '../../test/msw/server';
import { fetchArchive, readArchive, type SourceFile } from './archive';
import { archiveUrl } from './config';
import { writeOutput } from './write-output';

let folder: string;
beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'overpoint-'));
});
afterEach(() => rm(folder, { recursive: true, force: true }));

describe('fetchArchive', () => {
  it('downloads an archive once and then uses the cache', async () => {
    let downloads = 0;
    server.use(
      http.get(archiveUrl('t20s'), () => {
        downloads += 1;
        return HttpResponse.arrayBuffer(new Uint8Array([1, 2, 3]).buffer);
      }),
    );
    const first = await fetchArchive('t20s', folder);
    const second = await fetchArchive('t20s', folder);
    expect([...first]).toEqual([1, 2, 3]);
    expect([...second]).toEqual([1, 2, 3]);
    expect(downloads).toBe(1);
    expect(await readdir(folder)).toEqual(['t20s.zip']);
  });

  it('fails without caching anything if the download fails', async () => {
    server.use(http.get(archiveUrl('t20s'), () => new HttpResponse(null, { status: 503 })));
    await expect(fetchArchive('t20s', folder)).rejects.toThrow('HTTP 503');
    expect(await readdir(folder)).toEqual([]);
  });
});

describe('readArchive', () => {
  const read = (archive: Uint8Array) => {
    const files: SourceFile[] = [];
    readArchive(archive, (file) => files.push(file));
    return files;
  };

  it('reads only match files at the top level', () => {
    const archive = zipSync({
      '12.json': strToU8('{"name":"Zoë"}'),
      'README.txt': strToU8('About'),
      '../13.json': strToU8('{}'),
    });
    expect(read(archive)).toEqual([{ id: '12', content: '{"name":"Zoë"}' }]);
  });

  it('fails on a damaged file', () => {
    const archive = zipSync({ '12.json': strToU8('abcabcabcabc'.repeat(50)) });
    archive.fill(255, 37, 45);
    expect(() => read(archive)).toThrow();
  });
});

describe('writeOutput', () => {
  it('replaces earlier matches', async () => {
    await writeOutput(folder, { files: new Map([['1', '{}']]), indexJson: '[]' });
    await writeOutput(folder, { files: new Map([['2', '{"a":1}']]), indexJson: '[2]' });
    expect(await readdir(path.join(folder, 'matches'))).toEqual(['2.json']);
    expect(await readFile(path.join(folder, 'matches/2.json'), 'utf8')).toBe('{"a":1}');
    expect(await readFile(path.join(folder, 'index.json'), 'utf8')).toBe('[2]');
  });
});
