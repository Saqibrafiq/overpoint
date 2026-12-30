import { describe, expect, it } from 'vitest';
import { ball, out } from '../testing/builders';
import {
  battersCrossed,
  countsAsWicket,
  isBoundary,
  isBowlerWicket,
  countsInOver,
  runsConceded,
  totalRuns,
  validateDelivery,
} from './delivery';

const dismissal = (kind: Parameters<typeof out>[0]) => ({ kind, playerOut: 'asha', fielders: [] });

describe('runs and extras', () => {
  it.each([
    {
      name: 'runs off the bat',
      delivery: ball({ batterRuns: 3 }),
      legal: true,
      total: 3,
      conceded: 3,
    },
    {
      name: 'a wide',
      delivery: ball({ extras: { wides: 1 } }),
      legal: false,
      total: 1,
      conceded: 1,
    },
    {
      name: 'a wide to the boundary',
      delivery: ball({ extras: { wides: 5 } }),
      legal: false,
      total: 5,
      conceded: 5,
    },
    {
      name: 'a no-ball hit for six',
      delivery: ball({ batterRuns: 6, extras: { noBalls: 1 } }),
      legal: false,
      total: 7,
      conceded: 7,
    },
    {
      name: 'byes off a no-ball',
      delivery: ball({ extras: { noBalls: 1, byes: 2 } }),
      legal: false,
      total: 3,
      conceded: 1,
    },
    {
      name: 'leg byes',
      delivery: ball({ extras: { legByes: 4 } }),
      legal: true,
      total: 4,
      conceded: 0,
    },
    {
      name: 'penalty runs',
      delivery: ball({ batterRuns: 1, extras: { penalty: 5 } }),
      legal: true,
      total: 6,
      conceded: 1,
    },
  ])('counts $name', ({ delivery, legal, total, conceded }) => {
    expect(countsInOver(delivery)).toBe(legal);
    expect(totalRuns(delivery)).toBe(total);
    expect(runsConceded(delivery)).toBe(conceded);
  });

  it('tells a boundary from an all-run four', () => {
    expect(isBoundary(ball({ batterRuns: 4 }), 4)).toBe(true);
    expect(isBoundary(ball({ batterRuns: 4, nonBoundary: true }), 4)).toBe(false);
    expect(isBoundary(ball({ batterRuns: 4 }), 6)).toBe(false);
  });
});

describe('battersCrossed', () => {
  it.each([
    [false, 'a dot ball', ball()],
    [true, 'a single', ball({ batterRuns: 1 })],
    [false, 'a two', ball({ batterRuns: 2 })],
    [true, 'one bye', ball({ extras: { byes: 1 } })],
    [false, 'a plain wide', ball({ extras: { wides: 1 } })],
    [true, 'a wide on which they ran one', ball({ extras: { wides: 2 } })],
    [false, 'a wide that went for four', ball({ extras: { wides: 5 } })],
    [true, 'a single off a no-ball', ball({ batterRuns: 1, extras: { noBalls: 1 } })],
    [
      true,
      'a single with five overthrown penalty runs',
      ball({ batterRuns: 1, extras: { penalty: 5 } }),
    ],
  ])('is %s for %s', (crossed, _name, delivery) => {
    expect(battersCrossed(delivery)).toBe(crossed);
  });
});

describe('dismissals', () => {
  it('does not count an injured batter as a wicket, but does count retired out', () => {
    expect(countsAsWicket(dismissal('retired hurt'))).toBe(false);
    expect(countsAsWicket(dismissal('retired not out'))).toBe(false);
    expect(countsAsWicket(dismissal('retired out'))).toBe(true);
  });

  it('credits the bowler for a stumping but not for a run out', () => {
    expect(isBowlerWicket(dismissal('stumped'))).toBe(true);
    expect(isBowlerWicket(dismissal('run out'))).toBe(false);
  });
});

describe('validateDelivery', () => {
  it.each([
    ['a caught and bowled', ball(out('caught and bowled'))],
    ['a stumping off a wide', ball({ extras: { wides: 1 }, ...out('stumped') })],
    ['a run out off a no-ball', ball({ extras: { noBalls: 1 }, ...out('run out') })],
    ['the non-striker run out', ball(out('run out', 'bela'))],
    ['an injury on a no-ball', ball({ extras: { noBalls: 1 }, ...out('retired hurt') })],
    ['a new batter timed out', ball(out('timed out', 'dina'))],
    ['a waiting batter retired out', ball(out('retired out', 'dina'))],
  ])('accepts %s', (_name, delivery) => {
    expect(validateDelivery(delivery)).toEqual({ ok: true, value: delivery });
  });

  it.each([
    ['invalid-run-count', 'negative runs', ball({ batterRuns: -1 })],
    ['invalid-run-count', 'half a bye', ball({ extras: { byes: 0.5 } })],
    [
      'impossible-extras',
      'runs off the bat on a wide',
      ball({ batterRuns: 1, extras: { wides: 1 } }),
    ],
    [
      'impossible-extras',
      'a wide that is also a no-ball',
      ball({ extras: { wides: 1, noBalls: 1 } }),
    ],
    ['impossible-extras', 'byes and leg byes together', ball({ extras: { byes: 1, legByes: 1 } })],
    ['same-player-at-both-ends', 'one batter at both ends', ball({ nonStriker: 'asha' })],
    [
      'impossible-dismissal',
      'bowled off a no-ball',
      ball({ extras: { noBalls: 1 }, ...out('bowled') }),
    ],
    [
      'impossible-dismissal',
      'stumped off a no-ball',
      ball({ extras: { noBalls: 1 }, ...out('stumped') }),
    ],
    ['impossible-dismissal', 'caught off a wide', ball({ extras: { wides: 1 }, ...out('caught') })],
    [
      'dismissed-player-not-batting',
      'a player who is not at the crease',
      ball(out('bowled', 'dina')),
    ],
  ])('rejects %s: %s', (error, _name, delivery) => {
    expect(validateDelivery(delivery)).toEqual({ ok: false, error });
  });
});
