import type { AuthError } from '@supabase/supabase-js';
import { AppError } from '@/shared/lib/errors';
import { createClient } from '@/shared/lib/supabase/server';

function toSignInError(cause: AuthError) {
  if (cause.status === 429) return new AppError('rate-limited', 'rateLimited');
  if (cause.code === 'otp_expired') return new AppError('validation', 'linkExpired');
  return new AppError('unavailable', 'unavailable', { cause, retryable: true });
}

interface SignInLink {
  email: string;
  locale: string;
  /** The page that the link in the email opens. */
  page: string;
}

/** Sends a sign-in link. New addresses get an account, so nobody learns which ones exist. */
export async function sendLink({ email, locale, page }: SignInLink) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: page, data: { locale } },
  });
  if (error) throw toSignInError(error);
}

/** Signs in with the token of a link. Each token works once. */
export async function redeemLink(token: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: token, type: 'email' });
  if (error) throw toSignInError(error);
}

/** The email address of the signed-in user, or undefined for visitors. */
export async function readEmail() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.email;
}

export async function endSession() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: 'local' });
}
