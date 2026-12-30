import type { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '../errors';

/** The rules in the migrations say with a hint which one was broken. */
const brokenRules: Record<string, () => AppError> = {
  'last-admin': () => new AppError('conflict', 'lastAdmin'),
  'match-started': () => new AppError('conflict', 'matchStarted'),
  match: () => new AppError('not-found', 'notFound'),
  invitation: () => new AppError('not-found', 'invitationExpired'),
  'other-address': () => new AppError('forbidden', 'otherAddress'),
};

const errorCodes: Record<string, () => AppError> = {
  '42501': () => new AppError('forbidden', 'notAllowed'),
  // A foreign key or a check constraint.
  '23503': () => new AppError('validation', 'validation'),
  '23514': () => new AppError('validation', 'validation'),
};

/** Turns an error of the database API into ours. Its own text never reaches the user. */
export function toDatabaseError(cause: PostgrestError) {
  const known = brokenRules[cause.hint] ?? errorCodes[cause.code];
  return known?.() ?? new AppError('unavailable', 'unavailable', { cause, retryable: true });
}
