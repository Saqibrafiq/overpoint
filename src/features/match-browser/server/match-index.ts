import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '@/shared/lib/errors';
import { matchIndexSchema } from '@/shared/match-data/index-schema';
import { toSearchable } from '../domain/find-matches';
import { createVocabulary } from '../domain/suggest';

function countNames(names: readonly (string | undefined)[]) {
  const counts = new Map<string, number>();
  for (const name of names) if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  return counts;
}

async function readIndex() {
  const file = path.join(process.cwd(), 'public/data/index.json');
  const { matches } = matchIndexSchema.parse(JSON.parse(await readFile(file, 'utf8')));
  const competitions = [...countNames(matches.map(({ competition }) => competition))];
  const seasons = countNames(matches.map(({ season }) => season));

  return {
    matches,
    searchable: matches.map(toSearchable),
    byId: new Map(matches.map((match) => [match.id, match])),
    vocabulary: createVocabulary(matches),
    /** Most matches first. */
    competitions: competitions.sort((a, b) => b[1] - a[1]).map(([name]) => name),
    /** Newest first. */
    seasons: [...seasons.keys()].sort((a, b) => b.localeCompare(a)),
  };
}

let loaded: ReturnType<typeof readIndex> | undefined;

/** The generated list of all matches. Read once per server process. */
export async function loadMatchIndex() {
  loaded ??= readIndex();
  try {
    return await loaded;
  } catch (cause) {
    // The next request tries again.
    loaded = undefined;
    throw new AppError('unavailable', 'unavailable', { cause, retryable: true });
  }
}
