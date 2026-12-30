import type { MatchSummary } from '@/shared/match-data/index-schema';
import { cacheLife } from 'next/cache';
import { featuredMatches } from '../domain/featured';
import { findMatches } from '../domain/find-matches';
import { emptyQuery, pageSize, type MatchQuery } from '../domain/query';
import { suggestSearch } from '../domain/suggest';
import { loadMatchIndex } from './match-index';

/** One view of the list: the open pages, the total, and a better spelling if nothing was found. */
export async function getMatches(query: MatchQuery) {
  const { searchable, seasons, vocabulary } = await loadMatchIndex();
  const found = findMatches(searchable, query);
  const suggestion = query.q && found.length === 0 ? suggestSearch(query.q, vocabulary) : null;
  return {
    matches: found.slice(0, query.pages * pageSize),
    total: found.length,
    suggestion,
    seasons,
  };
}

const quickResults = 8;

/** The first few matches for the search dialog. */
export async function searchMatches(q: string) {
  const { matches, total } = await getMatches({ ...emptyQuery, q });
  return { matches: matches.slice(0, quickResults), total };
}

export async function getCompetitions() {
  const { competitions } = await loadMatchIndex();
  return competitions;
}

export async function getMatch(id: string): Promise<MatchSummary | null> {
  'use cache';
  cacheLife('max');
  const { byId } = await loadMatchIndex();
  return byId.get(id) ?? null;
}

export async function getFeaturedMatches() {
  'use cache';
  cacheLife('max');
  const { byId } = await loadMatchIndex();
  return Object.entries(featuredMatches).flatMap(([id, tag]) => {
    const match = byId.get(id);
    return match ? [{ match, tag }] : [];
  });
}
