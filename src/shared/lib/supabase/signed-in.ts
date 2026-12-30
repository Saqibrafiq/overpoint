import { AppError } from '../errors';
import { createClient } from './server';

/** The database as the signed-in user sees it. Visitors are asked to sign in. */
export async function signedInClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) throw new AppError('unauthorized', 'signInFirst');
  return { supabase, userId: data.claims.sub };
}
