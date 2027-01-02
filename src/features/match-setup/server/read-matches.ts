import { z } from 'zod';
import { idSchema, visibilitySchema } from '@/shared/lib/schemas';
import { type ClubClient, readRows } from '@/shared/lib/supabase/club-access';
import { rulesSchema, tossSchema } from '../schemas';

const summaryRow = z.object({
  id: idSchema,
  teamId: idSchema,
  opponentName: z.string(),
  startsAt: z.string(),
  ground: z.string().nullable(),
  competition: z.string().nullable(),
  visibility: visibilitySchema,
  status: z.enum(['scheduled', 'live', 'completed', 'abandoned']),
});
const summaryColumns = `id, teamId:team_id, opponentName:opponent_name, startsAt:starts_at, ground,
  competition, visibility, status`;

const listRow = summaryRow
  .extend({
    rules: rulesSchema,
    toss: tossSchema.nullable(),
    players: z.array(z.object({ count: z.number() })),
  })
  .transform(({ rules, toss, players, ...match }) => ({
    ...match,
    oversPerInnings: rules.oversPerInnings,
    playersPerSide: rules.playersPerSide,
    homePlayers: players[0]?.count ?? 0,
    hasToss: toss !== null,
  }));

export type MatchSummary = z.infer<typeof listRow>;

/** The club's matches, newest first. */
export async function readMatches({ supabase, clubId }: ClubClient) {
  const answer = await supabase
    .from('matches')
    .select(`${summaryColumns}, rules, toss, players:match_players(count)`)
    .eq('club_id', clubId)
    .eq('players.side', 'home')
    .order('starts_at', { ascending: false });
  return readRows(listRow, answer);
}

const matchRow = summaryRow.extend({
  rules: rulesSchema,
  toss: tossSchema.nullable(),
  players: z.array(
    z.object({
      id: idSchema,
      side: z.enum(['home', 'away']),
      playerId: idSchema.nullable(),
      opponentName: z.string().nullable(),
    }),
  ),
  events: z.array(z.unknown()),
});

/** A match with its line-ups, to change it or to copy it for a new one (FR-MS-06). */
export async function readMatch({ supabase, clubId }: ClubClient, id: string) {
  const answer = await supabase
    .from('matches')
    .select(
      `${summaryColumns}, rules, toss, events:match_events(id),
      players:match_players(id, side, playerId:player_id, opponentName:opponent_name)`,
    )
    .match({ id, club_id: clubId })
    .order('position', { referencedTable: 'players' })
    .limit(1, { referencedTable: 'events' });
  const [row] = readRows(matchRow, answer);
  if (!row) return null;
  const { events, players, ...match } = row;
  return {
    ...match,
    hasStarted: events.length > 0,
    home: players.filter(({ side }) => side === 'home'),
    away: players.filter(({ side }) => side === 'away'),
  };
}
