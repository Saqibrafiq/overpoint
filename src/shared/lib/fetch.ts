import type { z } from 'zod';
import { err, ok, type Result } from '@/domain/result';
import { AppError } from './errors';

interface FetchOptions {
  timeoutMs?: number;
  /** Extra attempts after the first one, for retryable errors only. */
  retries?: number;
  signal?: AbortSignal;
}

const firstDelayMs = 300;

function fromStatus(status: number) {
  const options = { context: { status: String(status) } };
  if (status === 404) return new AppError('not-found', 'notFound', options);
  if (status === 429) return new AppError('rate-limited', 'rateLimited', options);
  if (status >= 500)
    return new AppError('unavailable', 'unavailable', { ...options, retryable: true });
  return new AppError('unexpected', 'unexpected', options);
}

async function request(url: string, signal: AbortSignal): Promise<Result<unknown, AppError>> {
  let body: string;
  try {
    const response = await fetch(url, { signal });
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

/** Loads JSON and validates it. Features use this instead of `fetch`. */
export async function fetchJson<T>(
  url: string,
  schema: z.ZodType<T>,
  { timeoutMs = 8000, retries = 3, signal }: FetchOptions = {},
): Promise<Result<T, AppError>> {
  for (let attempt = 0; ; attempt += 1) {
    const response = await request(url, withTimeout(signal, timeoutMs));

    if (response.ok) return validate(response.value, schema);
    if (!response.error.options.retryable || attempt >= retries || signal?.aborted) return response;

    await wait(firstDelayMs * 2 ** attempt);
  }
}
