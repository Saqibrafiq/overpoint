import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cacheLife } from 'next/cache';
import { AppError } from '@/shared/lib/errors';
import { type MatchFile, matchFileSchema } from '@/shared/match-data/schema';

/** The generated file of a match with every ball. The id must be known to exist. */
export async function loadMatch(id: string): Promise<MatchFile> {
  'use cache';
  cacheLife('max');
  const file = path.join(
    /* turbopackIgnore: true */ process.cwd(),
    'public/data/matches',
    `${id}.json`,
  );
  try {
    return matchFileSchema.parse(JSON.parse(await readFile(file, 'utf8')));
  } catch (cause) {
    const context = { matchId: id };
    throw new AppError('unavailable', 'unavailable', { cause, retryable: true, context });
  }
}
