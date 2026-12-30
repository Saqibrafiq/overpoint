import type { z } from 'zod';
import { err, ok, type Result } from '@/domain/result';
import { AppError } from './errors';

interface FetchOptions {
  timeoutMs?: number;
  /** Extra attempts after the first one, for retryable errors only. */
  retries?: number;
  signal?: AbortSignal;
  /** Sent as JSON. Only for requests that can be repeated without harm. */
  body?: object;
}

const firstDelayMs = 300;

function fromStatus(status: number) {
  const options = { context: { status: String(status) } };
  if (status === 400) return new AppError('validation', 'validation', options);
  if (status === 401) return new AppError('unauthorized', 'signInFirst', options);
  if (status === 403) return new AppError('forbidden', 'notAllowed', options);
  if (status === 404) return new AppError('not-found', 'notFound', options);
  if (status === 429) return new AppError('rate-limited', 'rateLimited', options);
  if (status >= 500)
    return new AppError('unavailable', 'unavailable', { ...options, retryable: true });
  return new AppError('unexpected', 'unexpected', options);
}

const sending = (body: object): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

async function request(url: string, init: RequestInit): Promise<Result<unknown, AppError>> {
  let body: string;
  try {
    const response = await fetch(url, init);
    if (!response.ok) return err(fromStatus(response.status));
    body = await response.text();
  } catch (cause) {
    return err(new AppError('network', 'network', { cause, retryable: true }));
  }

  try {
    return ok(JSON.parse(body) as unknown);
  } catch (cause) {
    return err(new AppError('unexpected', 'unexpected', { cause }));
  }
}

const mayRetry = ({ options }: AppError, signal?: AbortSignal) =>
  options.retryable === true && !signal?.aborted;

function withTimeout(signal: AbortSignal | undefined, ms: number) {
  const timeout = AbortSignal.timeout(ms);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function validate<T>(value: unknown, schema: z.ZodType<T>): Result<T, AppError> {
  const parsed = schema.safeParse(value);
  if (parsed.success) return ok(parsed.data);
  return err(new AppError('unexpected', 'unexpected', { cause: parsed.error }));
}

/** Loads JSON, or sends some first, and validates the answer. Features use this instead of `fetch`. */
export async function fetchJson<T>(
  url: string,
  schema: z.ZodType<T>,
  { timeoutMs = 8000, retries = 3, signal, body }: FetchOptions = {},
): Promise<Result<T, AppError>> {
  for (let attempt = 0; ; attempt += 1) {
    const response = await request(url, {
      ...(body && sending(body)),
      signal: withTimeout(signal, timeoutMs),
    });

    if (response.ok) return validate(response.value, schema);
    if (attempt >= retries || !mayRetry(response.error, signal)) return response;

    await wait(firstDelayMs * 2 ** attempt);
  }
}
