import { type AppError, toAppError } from './errors';
import { reportError } from './report';

/** What a server action tells the browser. Never the original error, which may hold details. */
export type ActionResult =
  { ok: true } | { ok: false; error: Pick<AppError, 'kind' | 'messageKey'> };

/** Runs a server action. Whatever goes wrong is reported and becomes a typed result. */
export async function toActionResult(
  feature: string,
  run: () => Promise<void>,
): Promise<ActionResult> {
  try {
    await run();
    return { ok: true };
  } catch (thrown) {
    const { kind, messageKey } = toAppError(thrown);
    reportError(thrown, { feature });
    return { ok: false, error: { kind, messageKey } };
  }
}
