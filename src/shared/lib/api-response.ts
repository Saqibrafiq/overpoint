import { toActionResult } from './action-result';
import type { ErrorKind } from './errors';

const statuses: Partial<Record<ErrorKind, number>> = {
  validation: 400,
  unauthorized: 401,
  forbidden: 403,
  'not-found': 404,
  'rate-limited': 429,
  unavailable: 503,
};

/** Answers an API request. Errors become a status that `fetchJson` understands. */
export async function toApiResponse(feature: string, run: () => Promise<unknown>) {
  const result = await toActionResult(feature, run);
  const init = result.ok ? {} : { status: statuses[result.error.kind] ?? 500 };
  return Response.json(result.ok ? result.data : null, {
    ...init,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
