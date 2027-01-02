import type { DepartureKind } from '@/domain/delivery/delivery';
import type { MatchState } from '@/domain/events/state';
import { type EventDraft, preview, waitingBatters } from './match-view';

interface Departure {
  batter: string;
  kind: DepartureKind;
  /** Who comes in, if the scorer chose someone. */
  incoming: string | null;
}

/** A batter leaves between two balls. Null if that isn't possible now. */
export function planDeparture(match: MatchState, { batter, kind, incoming }: Departure) {
  const draft: EventDraft<'batter_retired'> = { type: 'batter_retired', payload: { batter, kind } };
  const gone = preview(match, draft);
  if (!gone.ok) return null;
  const isOver = gone.value.innings.at(-1)?.state.end !== null;
  const waiting = isOver ? [] : waitingBatters(gone.value).filter((id) => id !== batter);
  const next = waiting.find((id) => id === incoming) ?? waiting[0];
  if (next === undefined) return { draft, waiting };
  return { draft: { ...draft, payload: { batter, kind, incomingBatter: next } }, waiting };
}
