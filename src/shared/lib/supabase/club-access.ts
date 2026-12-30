import type { PostgrestError } from '@supabase/supabase-js';
import { z } from 'zod';
import { AppError } from '../errors';
import { idSchema, type Role, roleSchema } from '../schemas';
import { toDatabaseError } from './errors';
import { signedInClient } from './signed-in';

/** Reads what someone sent. The database checks the rules once more. */
export function parseInput<Schema extends z.ZodType>(schema: Schema, input: unknown) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new AppError('validation', 'validation');
  return parsed.data;
}

/**
 * The database for someone who has this role in the club, or a stronger one. Row-level security is
 * the final guard (ADR-0007).
 */
export async function clubClient(club: unknown, weakestRole: Role) {
  const clubId = parseInput(idSchema, club);
  const roles = roleSchema.options.slice(0, roleSchema.options.indexOf(weakestRole) + 1);
  const { supabase, userId } = await signedInClient();
  const { data, error } = await supabase
    .from('memberships')
    .select('role')
    .match({ club_id: clubId, user_id: userId })
    .in('role', roles);
  if (error) throw toDatabaseError(error);
  const role = roleSchema.safeParse(data[0]?.role).data;
  if (!role) throw new AppError('forbidden', 'notAllowed');
  return { supabase, clubId, role };
}

export type ClubClient = Awaited<ReturnType<typeof clubClient>>;

interface Answer {
  data: unknown;
  error: PostgrestError | null;
}

/** The rows of an answer, checked against their schema. */
export function readRows<Row extends z.ZodType>(row: Row, { data, error }: Answer) {
  if (error) throw toDatabaseError(error);
  return z.array(row).parse(data);
}

/** For changes to one row: without a changed row, it wasn't there or belongs to another club. */
export function expectChange(answer: Answer) {
  const rows = readRows(z.unknown(), answer);
  if (rows.length === 0) throw new AppError('not-found', 'notFound');
}
