import { Dexie, type EntityTable, type Table } from 'dexie';
import { AppError } from '@/shared/lib/errors';
import { mergeLogs } from '../domain/merge-logs';
import type { RecordedEvent } from '../schemas';
import type { EventLog } from './event-log';

interface EventRow extends RecordedEvent {
  matchId: string;
  sequence: number;
  id: string;
  /** A number, because the browser can't search for true and false. */
  isSent: 0 | 1;
}

interface SetAsideRow extends RecordedEvent {
  key: number;
  matchId: string;
}

class ScoringDatabase extends Dexie {
  declare events: Table<EventRow, [string, number]>;
  declare setAside: EntityTable<SetAsideRow, 'key'>;
  declare device: Table<{ key: 'device'; id: string }, 'device'>;

  constructor() {
    // Chrome otherwise confirms before the data is on the disk, and a flat battery could lose it.
    super('overpoint-scoring', { chromeTransactionDurability: 'strict' });
    this.version(1).stores({
      events: '[matchId+sequence], &id, [matchId+isSent+sequence]',
      setAside: '++key, matchId',
      device: 'key',
    });
  }
}

const db = new ScoringDatabase();

const toRow = (matchId: string, { event, recordedAt }: RecordedEvent, isSent: 0 | 1): EventRow => ({
  matchId,
  sequence: event.sequence,
  id: event.id,
  event,
  recordedAt,
  isSent,
});

const toRecorded = ({ event, recordedAt }: EventRow): RecordedEvent => ({ event, recordedAt });

const everyNumber = [Dexie.minKey, Dexie.maxKey] as const;

const rowsOf = (matchId: string) =>
  db.events
    .where('[matchId+sequence]')
    .between([matchId, everyNumber[0]], [matchId, everyNumber[1]]);

const unsentRowsOf = (matchId: string) =>
  db.events
    .where('[matchId+isSent+sequence]')
    .between([matchId, 0, everyNumber[0]], [matchId, 0, everyNumber[1]]);

/** The phone's own database. */
export const eventStore: EventLog = {
  readAll: async (matchId) => (await rowsOf(matchId).toArray()).map(toRecorded),

  add: async (matchId, recorded) => {
    try {
      await db.events.add(toRow(matchId, recorded, 0));
    } catch (cause) {
      const isTaken = cause instanceof Dexie.ConstraintError;
      throw isTaken
        ? new AppError('conflict', 'scoredElsewhere', { cause })
        : new AppError('unexpected', 'notSaved', { cause });
    }
  },

  readUnsent: async (matchId, limit) =>
    (await unsentRowsOf(matchId).limit(limit).toArray()).map(toRecorded),

  countUnsent: (matchId) => unsentRowsOf(matchId).count(),

  markSent: async (events) => {
    const ids = events.map(({ event }) => event.id);
    await db.events.where('id').anyOf(ids).modify({ isSent: 1 });
  },

  markUnsent: async (matchId, from) => {
    await db.events
      .where('[matchId+sequence]')
      .between([matchId, from], [matchId, Dexie.maxKey])
      .modify({ isSent: 0 });
  },

  // All or nothing, and no other tab can save a ball in between.
  adopt: (matchId, server) =>
    db.transaction('rw', db.events, db.setAside, async () => {
      const local = (await rowsOf(matchId).toArray()).map(toRecorded);
      const { shared, missing, unsent, setAside } = mergeLogs(local, server);
      await db.setAside.bulkAdd(setAside.map((recorded) => ({ ...recorded, matchId })));
      await db.events.bulkDelete(setAside.map(({ event }) => [matchId, event.sequence]));
      await db.events.bulkPut([
        ...[...shared, ...missing].map((recorded) => toRow(matchId, recorded, 1)),
        ...unsent.map((recorded) => toRow(matchId, recorded, 0)),
      ]);
      return setAside.length;
    }),
};

/** Tells this phone apart from others, also when the same person signs in on both. */
export function readDeviceId() {
  return db.transaction('rw', db.device, async () => {
    const known = await db.device.get('device');
    if (known) return known.id;
    const id = crypto.randomUUID();
    await db.device.add({ key: 'device', id });
    return id;
  });
}
