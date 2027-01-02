import type { z } from 'zod';
import { fetchJson } from '@/shared/lib/fetch';
import {
  type LockAnswer,
  lockAnswerSchema,
  type LockRequest,
  type MatchLog,
  matchLogSchema,
  type StoreAnswer,
  storeAnswerSchema,
  type StoreRequest,
} from '../schemas';

/** What the phone asks the server. Everything can be asked twice without harm. */
export interface Remote {
  store: (matchId: string, request: StoreRequest) => Promise<StoreAnswer>;
  readMatch: (matchId: string) => Promise<MatchLog>;
  takeLock: (matchId: string, request: LockRequest) => Promise<LockAnswer>;
}

/** Grounds have slow connections. The sync itself decides when to try again. */
const options = { timeoutMs: 15_000, retries: 0 };

async function ask<Answer>(path: string, schema: z.ZodType<Answer>, body?: object) {
  const answer = await fetchJson(`/api/matches/${path}`, schema, {
    ...options,
    ...(body && { body }),
  });
  if (!answer.ok) throw answer.error;
  return answer.value;
}

export const remote: Remote = {
  store: (matchId, request) => ask(`${matchId}/events`, storeAnswerSchema, request),
  readMatch: (matchId) => ask(`${matchId}/events`, matchLogSchema),
  takeLock: (matchId, request) => ask(`${matchId}/lock`, lockAnswerSchema, request),
};
