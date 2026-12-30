import type { RecordedEvent } from '../schemas';

/** The events of matches on this phone. What it confirms is never lost (FR-OF-02). */
export interface EventLog {
  readAll: (matchId: string) => Promise<RecordedEvent[]>;
  /** Saves a new event, still to be sent. Fails if another tab has already saved this number. */
  add: (matchId: string, recorded: RecordedEvent) => Promise<void>;
  /** The next events to send, in order. */
  readUnsent: (matchId: string, limit: number) => Promise<RecordedEvent[]>;
  countUnsent: (matchId: string) => Promise<number>;
  markSent: (events: readonly RecordedEvent[]) => Promise<void>;
  /** Sends everything from this number again, because the server doesn't have it. */
  markUnsent: (matchId: string, from: number) => Promise<void>;
  /** Takes over the events of the server. Returns how many of its own the phone set aside. */
  adopt: (matchId: string, server: readonly RecordedEvent[]) => Promise<number>;
}
