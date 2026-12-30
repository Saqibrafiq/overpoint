import type { messages } from '@/shared/i18n/messages';

export type ErrorKind =
  | 'validation' // bad input from user, URL or data file
  | 'not-found' // match, delivery or route does not exist
  | 'unauthorized' // not signed in, or session expired
  | 'forbidden' // signed in, but the role or club doesn't allow it
  | 'conflict' // the current state doesn't allow it, e.g. a club's last admin leaves
  | 'network' // offline, timeout, failed fetch
  | 'sync' // events could not be synced after retries
  | 'rate-limited' // AI report limit reached
  | 'unavailable' // AI provider or other dependency down
  | 'worker' // Web Worker or ONNX runtime failed
  | 'unexpected'; // a bug

type ErrorMessageKey = keyof (typeof messages)['en']['errors']['messages'];

interface AppErrorOptions {
  cause?: unknown;
  retryable?: boolean;
  /** matchId, deliveryId, modelVersion… never personal data. */
  context?: Record<string, string>;
}

/** The one error shape in the app. `messageKey` points to `errors.messages` in the translations. */
export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly kind: ErrorKind,
    readonly messageKey: ErrorMessageKey,
    readonly options: AppErrorOptions = {},
  ) {
    super(messageKey, { cause: options.cause });
  }
}

/** Turns anything that was thrown into an AppError. Unknown errors are bugs: `unexpected`. */
export function toAppError(error: unknown): AppError {
  return error instanceof AppError
    ? error
    : new AppError('unexpected', 'unexpected', { cause: error });
}
