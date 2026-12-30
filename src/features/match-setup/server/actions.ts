'use server';

import { toActionResult } from '@/shared/lib/action-result';
import { idSchema } from '@/shared/lib/schemas';
import { type ClubClient, clubClient, parseInput } from '@/shared/lib/supabase/club-access';
import { matchInfoSchema, matchSchema, opponentSchema, tossSchema } from '../schemas';
import * as matches from './matches';

/** Scorers and admins set up matches (FR-AC-02). */
const runAsScorer = <Data>(clubId: unknown, action: (client: ClubClient) => Promise<Data>) =>
  toActionResult('match-setup', async () => action(await clubClient(clubId, 'scorer')));

/** Creates a match, or changes it when it has an id. Returns its id. */
export async function saveMatch(clubId: string, id: string | null, match: unknown) {
  return runAsScorer(clubId, (client) =>
    matches.saveMatch(client, parseInput(idSchema.nullable(), id), parseInput(matchSchema, match)),
  );
}

export async function saveMatchInfo(clubId: string, id: string, info: unknown) {
  return runAsScorer(clubId, (client) =>
    matches.saveInfo(client, parseInput(idSchema, id), parseInput(matchInfoSchema, info)),
  );
}

export async function saveToss(clubId: string, id: string, toss: unknown) {
  return runAsScorer(clubId, (client) =>
    matches.saveToss(client, parseInput(idSchema, id), parseInput(tossSchema, toss)),
  );
}

/** The id is the one in the line-up of the match. */
export async function renameOpponent(clubId: string, id: string, opponent: unknown) {
  return runAsScorer(clubId, (client) =>
    matches.renameOpponent(
      client,
      parseInput(idSchema, id),
      parseInput(opponentSchema, opponent).name,
    ),
  );
}
