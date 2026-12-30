import { z } from 'zod';
import { reportError } from '@/shared/lib/report';
import { maxSearchLength } from '../domain/query';
import { getCompetitions, searchMatches } from './queries';

const searchSchema = z.string().trim().min(1).max(maxSearchLength);

/** Answers with JSON. Failures are reported, and the client only learns that it failed. */
async function respond(load: () => Promise<unknown>) {
  try {
    const headers = { 'Cache-Control': 'public, max-age=300' };
    return Response.json(await load(), { headers });
  } catch (error) {
    reportError(error, { feature: 'match-browser' });
    return Response.json({ error: 'unavailable' }, { status: 503 });
  }
}

export function searchResponse(q: string | null) {
  const parsed = searchSchema.safeParse(q);
  if (!parsed.success) return Response.json({ error: 'validation' }, { status: 400 });
  return respond(() => searchMatches(parsed.data));
}

export function competitionsResponse() {
  return respond(getCompetitions);
}
