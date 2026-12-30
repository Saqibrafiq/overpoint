import * as Sentry from '@sentry/nextjs';
import { AppError, type ErrorKind, toAppError } from './errors';

interface ReportContext {
  feature?: string;
  matchId?: string;
  deliveryId?: string;
  modelVersion?: string;
}

const expectedKinds: ReadonlySet<ErrorKind> = new Set([
  'validation',
  'not-found',
  'unauthorized',
  'forbidden',
  'conflict',
  'rate-limited',
]);

/** A short code people can read out. It is stored as the searchable Sentry tag `reference`. */
export function createReference() {
  const code = crypto.randomUUID();
  return `${code.slice(0, 4)}-${code.slice(4, 8)}`;
}

function getDigest(error: unknown) {
  return error instanceof Error && 'digest' in error ? String(error.digest) : undefined;
}

/** False for errors that are part of normal use, and when Sentry is not configured. */
export function shouldReport(error: unknown) {
  return !expectedKinds.has(toAppError(error).kind) && Sentry.isEnabled();
}

/**
 * The only way code reports errors. Returns the reference code to show to the user, or undefined
 * when nothing was sent. Error screens use `useErrorReport` instead.
 */
export function reportError(
  error: unknown,
  context: ReportContext = {},
  reference = createReference(),
): string | undefined {
  if (!shouldReport(error)) return undefined;

  const { kind, options } = toAppError(error);
  Sentry.captureException(error instanceof AppError ? (error.cause ?? error) : error, {
    // `digest` links an error shown in the browser to the original one on the server.
    tags: { ...options.context, ...context, kind, reference, digest: getDigest(error) },
  });
  return reference;
}
