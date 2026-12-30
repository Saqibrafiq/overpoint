import { type AppError, toAppError } from './errors';
import { reportError } from './report';

/** What a server action tells the browser. Never the original error, which may hold details. */
export type ActionResult<Data = undefined> =
  { ok: true; data: Data } | { ok: false; error: Pick<AppError, 'kind' | 'messageKey'> };

/** Runs a server action. Whatever goes wrong is reported and becomes a typed result. */
export async function toActionResult<Data>(
  feature: string,
  run: () => Promise<Data>,
): Promise<ActionResult<Data>> {
  try {
    return { ok: true, data: await run() };
  } catch (thrown) {
    const { kind, messageKey } = toAppError(thrown);
    reportError(thrown, { feature });
    return { ok: false, error: { kind, messageKey } };
  }
}
