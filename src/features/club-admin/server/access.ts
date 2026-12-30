import type { PostgrestError } from '@supabase/supabase-js';
import { z } from 'zod';
import { AppError } from '@/shared/lib/errors';
import { toDatabaseError } from '@/shared/lib/supabase/errors';
import { signedInClient } from '@/shared/lib/supabase/signed-in';
import { idSchema } from '../schemas';

/** Reads what someone sent. The database checks the rules once more. */
export function parseInput<Schema extends z.ZodType>(schema: Schema, input: unknown) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new AppError('validation', 'validation');
  return parsed.data;
}

/** The database for an admin of this club. Row-level security is the final guard (ADR-0007). */
export async function adminClient(club: unknown) {
  const clubId = parseInput(idSchema, club);
  const { supabase, userId } = await signedInClient();
  const { data, error } = await supabase
    .from('memberships')
    .select('role')
    .match({ club_id: clubId, user_id: userId, role: 'admin' });
  if (error) throw toDatabaseError(error);
  if (data.length === 0) throw new AppError('forbidden', 'notAllowed');
  return { supabase, clubId };
}

export type AdminClient = Awaited<ReturnType<typeof adminClient>>;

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
