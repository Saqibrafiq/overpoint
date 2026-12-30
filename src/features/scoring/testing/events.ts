import type { MatchEvent } from '@/domain/events/events';
import { createUlid } from '../domain/ulid';
import type { RecordedEvent } from '../schemas';

/** An event with this number. Every call makes a different one, as another phone would. */
export function recorded(sequence: number): RecordedEvent {
  const event: MatchEvent = {
    id: createUlid(),
    sequence,
    type: 'penalty_runs',
    payload: { team: 'home', runs: 5 },
  };
  return { event: { ...event, version: 1 }, recordedAt: '2026-06-01T12:00:00Z' };
}
