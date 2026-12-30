import type { RecordedEvent } from '../schemas';

/** What a phone has to change so that it agrees with the server. */
interface Merge {
  /** Events that both have. */
  shared: RecordedEvent[];
  /** Events the phone doesn't have yet. */
  missing: RecordedEvent[];
  /** Follows on from what the server has, so it can still be sent. */
  unsent: RecordedEvent[];
  /** Another phone went on without these. They can't be sent any more, but they are kept. */
  setAside: RecordedEvent[];
}

/** Compares the events of a match on a phone with those on the server, which are the truth. */
export function mergeLogs(
  local: readonly RecordedEvent[],
  server: readonly RecordedEvent[],
): Merge {
  const difference = local.findIndex(({ event }, index) => event.id !== server[index]?.event.id);
  const agreed = difference === -1 ? local.length : difference;
  const missing = server.slice(agreed);
  const rest = local.slice(agreed);
  return {
    shared: server.slice(0, agreed),
    missing,
    unsent: missing.length === 0 ? rest : [],
    setAside: missing.length === 0 ? [] : rest,
  };
}
