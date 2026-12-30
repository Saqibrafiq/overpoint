import { toApiResponse } from '@/shared/lib/api-response';
import { idSchema } from '@/shared/lib/schemas';
import { parseInput } from '@/shared/lib/supabase/club-access';
import { toDatabaseError } from '@/shared/lib/supabase/errors';
import { signedInClient } from '@/shared/lib/supabase/signed-in';
import { type LockAnswer, lockRequestSchema, type MatchLog, storeRequestSchema } from '../schemas';
import { readEvents, readLock, storeEvents } from './events';

/**
 * These are API routes and not server actions: a phone that was offline during a release still
 * runs the old app, which doesn't know the new address of an action (ADR-0006).
 */
const respond = (run: () => Promise<unknown>) => toApiResponse('scoring', run);

const readBody = (request: Request) => request.json().catch(() => null) as Promise<unknown>;

export const eventsResponse = (match: string) =>
  respond(async (): Promise<MatchLog> => {
    const matchId = parseInput(idSchema, match);
    const { supabase } = await signedInClient();
    const [events, lockedBy] = await Promise.all([
      readEvents(supabase, matchId),
      readLock(supabase, matchId),
    ]);
    return { events, lockedBy };
  });

export const storeResponse = (match: string, request: Request) =>
  respond(async () => {
    const matchId = parseInput(idSchema, match);
    const events = parseInput(storeRequestSchema, await readBody(request));
    const { supabase } = await signedInClient();
    return storeEvents(supabase, matchId, events);
  });

export const lockResponse = (match: string, request: Request) =>
  respond(async (): Promise<LockAnswer> => {
    const matchId = parseInput(idSchema, match);
    const { deviceId, lastSequence } = parseInput(lockRequestSchema, await readBody(request));
    const { supabase } = await signedInClient();
    const { error } = await supabase.rpc('take_scoring_lock', {
      match_id: matchId,
      device_id: deviceId,
      last_sequence: lastSequence,
    });
    if (error?.hint === 'sequence') return { status: 'behind' };
    if (error) throw toDatabaseError(error);
    return { status: 'taken' };
  });
