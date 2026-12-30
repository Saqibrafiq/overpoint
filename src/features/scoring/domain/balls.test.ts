import { describe, expect, it } from 'vitest';
import type { Delivery } from '@/domain/delivery/delivery';
import { latest, refusal, underWay } from '@/domain/testing/match';
import { clubRulePresets } from '@/domain/match/club-rules';
import { createBall, createWicket, creaseOf, type Wicket } from './balls';

const rules = clubRulePresets.t20;
const match = underWay();
const crease = creaseOf(latest(match).state, 'a11');

const isPossible = (delivery: Delivery) =>
  refusal(match, { type: 'delivery_recorded', payload: { delivery, incomingBatter: 'h3' } });

describe('creaseOf', () => {
  it('knows who faces, also after the scorer swapped the ends', () => {
    const { state } = latest(match);
    expect(crease).toEqual({ batter: 'h1', nonStriker: 'h2', bowler: 'a11' });
    expect(creaseOf(state, 'a11', true)).toMatchObject({ batter: 'h2', nonStriker: 'h1' });
  });

  it('lets the last batter face alone, from either end', () => {
    const { state } = latest(match);
    const alone = { ...state, ends: { striker: null, nonStriker: 'h2' } };
    expect(creaseOf(alone, 'a11', true)).toEqual({ batter: 'h2', nonStriker: null, bowler: 'a11' });
  });
});

describe('createBall', () => {
  it.each([
    [
      { kind: 'normal', runs: 4 },
      { batterRuns: 4, extras: {} },
    ],
    [
      { kind: 'wide', runs: 1 },
      { batterRuns: 0, extras: { wides: 2 } },
    ],
    [
      { kind: 'noBall', runs: 4 },
      { batterRuns: 4, extras: { noBalls: 1 } },
    ],
    [
      { kind: 'noBall', runs: 2, source: 'byes' },
      { batterRuns: 0, extras: { noBalls: 1, byes: 2 } },
    ],
    [
      { kind: 'noBall', runs: 0, source: 'legByes' },
      { batterRuns: 0, extras: { noBalls: 1 } },
    ],
    [
      { kind: 'bye', runs: 3 },
      { batterRuns: 0, extras: { byes: 3 } },
    ],
    [
      { kind: 'legBye', runs: 1 },
      { batterRuns: 0, extras: { legByes: 1 } },
    ],
  ] as const)('records %o', (outcome, expected) => {
    expect(createBall(crease, outcome, rules)).toEqual({ ...crease, ...expected, dismissals: [] });
  });

  it('uses the penalty of the league', () => {
    const ball = createBall(crease, { kind: 'wide', runs: 0 }, { wideRuns: 2, noBallRuns: 1 });
    expect(ball.extras).toEqual({ wides: 2 });
  });
});

describe('createWicket', () => {
  const wicket: Wicket = {
    how: 'run out',
    kind: 'normal',
    runs: 1,
    playerOut: 'h2',
    fielder: 'a4',
  };

  it('records who was run out, by whom, and the runs before', () => {
    const ball = createWicket(crease, wicket, rules);
    expect(ball).toMatchObject({
      batterRuns: 1,
      dismissals: [{ kind: 'run out', playerOut: 'h2', fielders: ['a4'] }],
    });
    expect(isPossible(ball)).toBeNull();
  });

  it('ignores answers that do not belong to this kind of wicket', () => {
    const ball = createWicket(crease, { ...wicket, how: 'bowled', kind: 'wide' }, rules);
    expect(ball).toEqual({
      ...crease,
      batterRuns: 0,
      extras: {},
      dismissals: [{ kind: 'bowled', playerOut: 'h1', fielders: [] }],
    });
    expect(isPossible(ball)).toBeNull();
  });

  it('knows a catch by the bowler', () => {
    const ball = createWicket(crease, { ...wicket, how: 'caught', fielder: 'a11' }, rules);
    expect(ball.dismissals[0]?.kind).toBe('caught and bowled');
  });

  it('records a stumping off a wide and a run out off a no-ball', () => {
    const stumped = createWicket(crease, { ...wicket, how: 'stumped', kind: 'wide' }, rules);
    expect(stumped.extras).toEqual({ wides: 1 });
    expect(isPossible(stumped)).toBeNull();
    const runOut = createWicket(crease, { ...wicket, kind: 'noBall', fielder: null }, rules);
    expect(runOut).toMatchObject({ batterRuns: 1, extras: { noBalls: 1 } });
    expect(isPossible(runOut)).toBeNull();
  });
});
