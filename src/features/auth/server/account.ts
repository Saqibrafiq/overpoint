import { toDatabaseError } from '@/shared/lib/supabase/errors';
import { signedInClient } from '@/shared/lib/supabase/signed-in';

/** Everything stored about the signed-in user (FR-AC-05). */
export async function readMyData(): Promise<unknown> {
  const { supabase } = await signedInClient();
  const { data, error } = await supabase.rpc('export_my_data').overrideTypes<unknown>();
  if (error) throw toDatabaseError(error);
  return data;
}

/** Deletes the signed-in user. Matches they scored stay, without their name. */
export async function deleteMyAccount() {
  const { supabase } = await signedInClient();
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw toDatabaseError(error);
  await supabase.auth.signOut({ scope: 'local' });
}
