import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { BuildOutput } from './collect';

const filesAtOnce = 64;

/** Replaces the generated files. Matches that are no longer part of the data disappear. */
export async function writeOutput(
  outputDir: string,
  { files, indexJson }: Pick<BuildOutput, 'files' | 'indexJson'>,
) {
  const matchesDir = path.join(outputDir, 'matches');
  await rm(matchesDir, { recursive: true, force: true });
  await mkdir(matchesDir, { recursive: true });
  const entries = [...files];
  for (let start = 0; start < entries.length; start += filesAtOnce) {
    const batch = entries.slice(start, start + filesAtOnce);
    await Promise.all(
      batch.map(([id, json]) => writeFile(path.join(matchesDir, `${id}.json`), json)),
    );
  }
  await writeFile(path.join(outputDir, 'index.json'), indexJson);
}
