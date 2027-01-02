import { describe, expect, it, vi } from 'vitest';
import type { RecordedEvent } from '../schemas';
import { recorded } from '../testing/events';
import { createFakeServer } from '../testing/fake-server';
import { createMemoryLog } from '../testing/memory-log';
import { claimMatch, keepInSync, syncMatch } from './sync-match';

const match = 'match';
const ids = (events: readonly RecordedEvent[]) => events.map(({ event }) => event.id);

function phone(remote: ReturnType<typeof createFakeServer>, deviceId: string) {
  const log = createMemoryLog();
  const parts = { log, remote, deviceId };
  return {
    log,
    sync: () => syncMatch(parts, match),
    keepInSync: () => keepInSync(parts, match),
    takeOver: () => claimMatch(parts, match, { isForced: true }),
    score: async (balls = 1) => {
      for (let ball = 0; ball < balls; ball += 1) {
        await log.add(match, recorded((await log.readAll(match)).length + 1));
      }
    },
  };
}

describe('syncMatch', () => {
  it('sends a long innings in order, in several parts', async () => {
    const server = createFakeServer();
    const store = vi.spyOn(server, 'store');
    const scorer = phone(server, 'one');
    await scorer.takeOver();
    await scorer.score(120);

    expect(await scorer.sync()).toBe('saved');
    expect(store).toHaveBeenCalledTimes(3);
    expect(ids(server.events)).toEqual(ids(await scorer.log.readAll(match)));
    expect(await scorer.log.countUnsent(match)).toBe(0);
  });

  it('sends events again that the server lost', async () => {
    const server = createFakeServer();
    const scorer = phone(server, 'one');
    await scorer.takeOver();
    await scorer.score(5);
    await scorer.sync();
    server.events.length = 2;
    await scorer.score();

    expect(await scorer.sync()).toBe('saved');
    expect(ids(server.events)).toEqual(ids(await scorer.log.readAll(match)));
  });

  it('gives up when the server never agrees', async () => {
    const server = createFakeServer();
    const scorer = phone(server, 'one');
    await scorer.score(3);
    vi.spyOn(server, 'store').mockResolvedValue({ status: 'out-of-order', expected: 1 });

    await expect(scorer.sync()).rejects.toMatchObject({ kind: 'sync' });
    expect(await scorer.log.countUnsent(match)).toBe(3);
  });

  it('stops when the server has other events in the same place', async () => {
    const server = createFakeServer();
    const scorer = phone(server, 'one');
    await scorer.score();
    vi.spyOn(server, 'store').mockResolvedValue({ status: 'out-of-order', expected: 4 });

    expect(await scorer.sync()).toBe('lock-lost');
  });
});

describe('taking over', () => {
  it('gives the new phone every event, and the old one stops', async () => {
    const server = createFakeServer();
    const [first, second] = [phone(server, 'one'), phone(server, 'two')];
    await first.takeOver();
    await first.score(3);
    await first.sync();

    expect(await second.takeOver()).toBe(0);
    await second.score(2);
    await second.sync();
    await first.score();

    expect(await first.sync()).toBe('lock-lost');
    expect(server.events).toHaveLength(5);
    expect(ids(server.events)).toEqual(ids(await second.log.readAll(match)));
  });

  it('keeps balls that another phone went on without', async () => {
    const server = createFakeServer();
    const [first, second] = [phone(server, 'one'), phone(server, 'two')];
    await first.takeOver();
    await first.score(3);
    const lost = await first.log.readAll(match);
    await second.takeOver();
    await second.score();
    await second.sync();

    expect(await first.takeOver()).toBe(3);
    expect(first.log.setAside).toEqual(lost);
    expect(await first.log.readAll(match)).toEqual(server.events);
  });

  it('starts again when a ball arrives during the handover', async () => {
    const server = createFakeServer();
    const [first, second] = [phone(server, 'one'), phone(server, 'two')];
    await first.takeOver();
    await first.score(2);
    const readMatch = server.readMatch;
    vi.spyOn(server, 'readMatch').mockImplementationOnce(async (id) => {
      const log = await readMatch(id);
      await first.sync();
      return log;
    });

    await second.takeOver();
    expect(await second.log.readAll(match)).toHaveLength(2);
  });

  it('does not wait forever for a phone that is faster', async () => {
    const server = createFakeServer();
    vi.spyOn(server, 'takeLock').mockResolvedValue({ status: 'behind' });

    await expect(phone(server, 'one').takeOver()).rejects.toMatchObject({ kind: 'sync' });
  });
});

describe('keepInSync', () => {
  it('takes a match that nobody scores, also when it was started offline', async () => {
    const server = createFakeServer();
    const scorer = phone(server, 'one');
    await scorer.score(3);
    expect(await scorer.keepInSync()).toBe('saved');
    expect(server.events).toHaveLength(3);
  });

  it('never takes a match from another phone by itself', async () => {
    const server = createFakeServer();
    const [first, second] = [phone(server, 'one'), phone(server, 'two')];
    await first.takeOver();
    await second.score();
    expect(await second.keepInSync()).toBe('lock-lost');
    expect(await second.log.countUnsent(match)).toBe(1);
  });

  it('asks before it sets balls aside, even if nobody holds the lock', async () => {
    const server = createFakeServer();
    server.events.push(recorded(1));
    const scorer = phone(server, 'one');
    await scorer.score();
    expect(await scorer.keepInSync()).toBe('lock-lost');
    expect(scorer.log.setAside).toEqual([]);
  });
});

/** Random numbers that are the same in every run. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

describe('a bad connection', () => {
  it.each(Array.from({ length: 50 }, (_, index) => index + 1))(
    'loses nothing and stores nothing twice (case %i)',
    async (seed) => {
      const random = createRandom(seed);
      let isBad = true;
      const server = createFakeServer(() => {
        if (!isBad || random() < 0.4) return null;
        return random() < 0.5 ? 'request-lost' : 'answer-lost';
      });
      const phones = [phone(server, 'one'), phone(server, 'two')] as const;
      const patiently = async <Answer>(action: () => Promise<Answer>) => {
        for (;;) {
          const answer = await action().catch(() => undefined);
          if (answer !== undefined) return answer;
        }
      };

      let scorer: (typeof phones)[number] = phones[0];
      await patiently(scorer.takeOver);
      for (let turn = 0; turn < 40; turn += 1) {
        await scorer.score(Math.ceil(random() * 6));
        await scorer.sync().catch(() => undefined);
        if (random() < 0.1) {
          await patiently(scorer.sync);
          scorer = scorer === phones[0] ? phones[1] : phones[0];
          await patiently(scorer.takeOver);
        }
      }
      isBad = false;

      expect(await scorer.sync()).toBe('saved');
      const stored = server.events;
      expect(ids(stored)).toEqual(ids(await scorer.log.readAll(match)));
      expect(new Set(ids(stored)).size).toBe(stored.length);
      expect(stored.map(({ event }) => event.sequence)).toEqual(
        stored.map((_, index) => index + 1),
      );
      expect(phones.flatMap(({ log }) => log.setAside)).toEqual([]);
    },
  );
});
