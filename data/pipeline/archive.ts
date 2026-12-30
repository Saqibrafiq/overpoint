import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { strFromU8, Unzip, UnzipInflate } from 'fflate';
import { archiveUrl } from './config';

const downloadTimeoutMs = 5 * 60_000;
const chunkSize = 1 << 20;

export interface SourceFile {
  id: string;
  content: string;
}

/** Downloads an archive once. Later builds use the copy in the cache folder. */
export async function fetchArchive(name: string, cacheDir: string): Promise<Uint8Array> {
  const file = path.join(cacheDir, `${name}.zip`);
  if (existsSync(file)) return readFile(file);

  const response = await fetch(archiveUrl(name), {
    signal: AbortSignal.timeout(downloadTimeoutMs),
  });
  if (!response.ok) throw new Error(`Download of ${name} failed: HTTP ${String(response.status)}`);
  const archive = new Uint8Array(await response.arrayBuffer());

  await mkdir(cacheDir, { recursive: true });
  // Written under another name first, so that an interrupted write is never used as the cache.
  await writeFile(`${file}.part`, archive);
  await rename(`${file}.part`, file);
  return archive;
}

/** Unpacks the match files one after another, as an archive is far larger once unpacked. */
export function readArchive(archive: Uint8Array, onFile: (file: SourceFile) => void) {
  const unzip = new Unzip((entry) => {
    const id = /^(\w+)\.json$/.exec(entry.name)?.[1];
    if (!id) return;
    const chunks: Uint8Array[] = [];
    entry.ondata = (error, chunk, isFinal) => {
      // fflate passes null when there is no error, although its types leave that out.
      const failure: Error | null = error;
      if (failure) throw failure;
      chunks.push(chunk);
      if (isFinal) onFile({ id, content: strFromU8(Buffer.concat(chunks)) });
    };
    entry.start();
  });
  unzip.register(UnzipInflate);
  for (let start = 0; start < archive.length; start += chunkSize) {
    const end = start + chunkSize;
    unzip.push(archive.subarray(start, end), end >= archive.length);
  }
}
