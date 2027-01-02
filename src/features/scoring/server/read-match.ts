import { z } from 'zod';
import type { Side } from '@/domain/events/events';
import { idSchema } from '@/shared/lib/schemas';
import { type ClubClient, readRows } from '@/shared/lib/supabase/club-access';
import { clubRulesSchema, tossSchema } from '@/shared/match-events/schema';

const matchRow = z.object({
  id: idSchema,
  opponentName: z.string(),
  competition: z.string().nullable(),
  rules: clubRulesSchema,
  toss: tossSchema.nullable(),
  club: z.object({ name: z.string() }),
});

const playerRow = z.object({
  id: idSchema,
  side: z.enum(['home', 'away']),
  position: z.number(),
  name: z.string().nullable(),
});

/** What the scoring screen has to know before the first ball. Null if there is no such match. */
export async function readMatchToScore({ supabase, clubId }: ClubClient, matchId: string) {
  const [matches, lineup] = await Promise.all([
    supabase
      .from('matches')
      .select('id, opponentName:opponent_name, competition, rules, toss, club:clubs(name)')
      .match({ id: matchId, club_id: clubId }),
    supabase.rpc('match_lineup', { match_id: matchId }).overrideTypes<unknown>(),
  ]);
  const [match] = readRows(matchRow, matches);
  if (!match) return null;
  const { club, opponentName, ...rest } = match;
  const players = readRows(playerRow, lineup);
  const idsOf = (team: Side) => players.filter(({ side }) => side === team).map(({ id }) => id);
  return {
    ...rest,
    clubId,
    teams: { home: club.name, away: opponentName },
    lineups: { home: idsOf('home'), away: idsOf('away') },
    players: Object.fromEntries(players.map(({ id, ...player }) => [id, player])),
  };
}

type MatchToRead = NonNullable<Awaited<ReturnType<typeof readMatchToScore>>>;

export type ScoringMatch = MatchToRead & { toss: NonNullable<MatchToRead['toss']> };
