import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { AppError } from '@/shared/lib/errors';
import { idSchema } from '@/shared/lib/schemas';
import { readRows } from '@/shared/lib/supabase/club-access';
import { toDatabaseError } from '@/shared/lib/supabase/errors';
import { matchEventSchema } from '@/shared/match-events/schema';
import { addEvents, fitsSetup, statusOf } from '../domain/check-events';
import type { RecordedEvent, StoreAnswer, StoreRequest } from '../schemas';

/** The database returns at most 1000 rows at once, and a long match can have more events. */
const pageSize = 500;

const eventRow = z
  .looseObject({ recordedAt: z.iso.datetime({ offset: true }) })
  .transform(({ recordedAt, ...event }) => ({ event, recordedAt }))
  .pipe(z.object({ event: matchEventSchema, recordedAt: z.string() }));

/** Every event of a match, in order. Without access there are none. */
export async function readEvents(supabase: SupabaseClient, matchId: string) {
  const events: RecordedEvent[] = [];
  for (;;) {
    const answer = await supabase
      .from('match_events')
      .select('id, sequence, type, version, payload, recordedAt:client_created_at')
      .eq('match_id', matchId)
      .gt('sequence', events.length)
      .order('sequence')
      .limit(pageSize);
    const page = readRows(eventRow, answer);
    events.push(...page);
    if (page.length < pageSize) return events;
  }
}

/** The device that scores the match. Only members of the club can see it. */
export async function readLock(supabase: SupabaseClient, matchId: string) {
  const answer = await supabase.from('scoring_locks').select('device_id').eq('match_id', matchId);
  const [lock] = readRows(z.object({ device_id: z.string() }), answer);
  return lock?.device_id ?? null;
}

const setupRow = z.object({
  status: z.string(),
  rules: z.unknown(),
  toss: z.unknown(),
  players: z.array(z.object({ id: idSchema, side: z.enum(['home', 'away']) })),
});

async function readSetup(supabase: SupabaseClient, matchId: string) {
  const answer = await supabase
    .from('matches')
    .select('status, rules, toss, players:match_players(id, side)')
    .eq('id', matchId)
    .order('position', { referencedTable: 'players' });
  const [setup] = readRows(setupRow, answer);
  if (!setup) throw new AppError('not-found', 'notFound');
  const idsOf = (team: 'home' | 'away') =>
    setup.players.filter(({ side }) => side === team).map(({ id }) => id);
  return { ...setup, lineups: { home: idsOf('home'), away: idsOf('away') } };
}

type Setup = Awaited<ReturnType<typeof readSetup>>;

/** The match with the new events. The phone checked them too, so a refusal is a bug. */
function check(setup: Setup, stored: RecordedEvent[], added: RecordedEvent[]) {
  const events = added.map(({ event }) => event);
  const [first] = events;
  const hasOtherSetup = first?.type === 'match_started' && !fitsSetup(first.payload, setup);
  const match = addEvents(
    stored.map(({ event }) => event),
    events,
  );
  if (hasOtherSetup || !match.ok) throw new AppError('validation', 'validation');
  return match.value;
}

async function insert(
  supabase: SupabaseClient,
  matchId: string,
  { deviceId, events }: StoreRequest,
): Promise<StoreAnswer> {
  const rows = events.map(({ event, recordedAt }) => ({
    ...event,
    match_id: matchId,
    device_id: deviceId,
    client_created_at: recordedAt,
  }));
  const { error } = await supabase
    .from('match_events')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (!error) return { status: 'stored' };
  if (error.hint === 'lock') return { status: 'lock-lost' };
  if (error.hint === 'sequence') {
    return { status: 'out-of-order', expected: z.coerce.number().parse(error.details) };
  }
  throw toDatabaseError(error);
}

/** Stores the next events of a match. Only the device with the scoring lock can (FR-SC-12). */
export async function storeEvents(
  supabase: SupabaseClient,
  matchId: string,
  { deviceId, events }: StoreRequest,
): Promise<StoreAnswer> {
  const setup = await readSetup(supabase, matchId);
  const stored = await readEvents(supabase, matchId);
  const known = new Set(stored.map(({ event }) => event.id));
  const added = events.filter(({ event }) => !known.has(event.id));

  // Events that don't come next can't be checked. The database refuses them and says why.
  const isNext = added[0]?.event.sequence === stored.length + 1;
  if (added.length > 0 && !isNext) return insert(supabase, matchId, { deviceId, events: added });

  const status = statusOf(check(setup, stored, added));
  if (added.length > 0) {
    const answer = await insert(supabase, matchId, { deviceId, events: added });
    if (answer.status !== 'stored') return answer;
  }
  if (status !== setup.status) {
    const { error } = await supabase.from('matches').update({ status }).eq('id', matchId);
    if (error) throw toDatabaseError(error);
  }
  return { status: 'stored' };
}
