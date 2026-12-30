import type { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '@/shared/lib/errors';
import { createClient } from '@/shared/lib/supabase/server';

function toAccountError(cause: PostgrestError) {
  if (cause.hint === 'last-admin') return new AppError('conflict', 'lastAdmin');
  if (cause.code === '42501') return new AppError('unauthorized', 'signInFirst');
  return new AppError('unavailable', 'unavailable', { cause, retryable: true });
}

/** Everything stored about the signed-in user (FR-AC-05). */
export async function readMyData(): Promise<unknown> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('export_my_data').overrideTypes<unknown>();
  if (error) throw toAccountError(error);
  return data;
}

/** Deletes the signed-in user. Matches they scored stay, without their name. */
export async function deleteMyAccount() {
  const supabase = await createClient();
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw toAccountError(error);
  await supabase.auth.signOut({ scope: 'local' });
}
