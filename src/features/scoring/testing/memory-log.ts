import { mergeLogs } from '../domain/merge-logs';
import type { RecordedEvent } from '../schemas';
import type { EventLog } from '../sync/event-log';

/** The log of one match, without a browser. The real one has its own tests in real browsers. */
export function createMemoryLog() {
  let events: RecordedEvent[] = [];
  const sent = new Set<string>();
  const setAside: RecordedEvent[] = [];
  const unsent = () => events.filter(({ event }) => !sent.has(event.id));

  const log: EventLog = {
    readAll: () => Promise.resolve([...events]),
    add: (_match, recorded) => {
      events.push(recorded);
      return Promise.resolve();
    },
    readUnsent: (_match, limit) => Promise.resolve(unsent().slice(0, limit)),
    countUnsent: () => Promise.resolve(unsent().length),
    markSent: (marked) => {
      for (const { event } of marked) sent.add(event.id);
      return Promise.resolve();
    },
    markUnsent: (_match, from) => {
      for (const { event } of events) if (event.sequence >= from) sent.delete(event.id);
      return Promise.resolve();
    },
    adopt: (_match, server) => {
      const merged = mergeLogs(events, server);
      events = [...server, ...merged.unsent];
      for (const { event } of server) sent.add(event.id);
      setAside.push(...merged.setAside);
      return Promise.resolve(merged.setAside.length);
    },
  };
  return { ...log, setAside };
}
