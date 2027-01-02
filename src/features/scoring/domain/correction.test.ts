import { describe, expect, it } from 'vitest';
import type { MatchState } from '@/domain/events/state';
import {
  dots,
  latest,
  record,
  score,
  secondInnings,
  underWay,
  wicket,
} from '@/domain/testing/match';
import { createBall, createWicket } from './balls';
import { findBall, listChanges, planCorrection, withCrease } from './correction';

/** The ball with this number, counted over the whole match. */
function ballAt(match: MatchState, number: number) {
  const ids = match.innings.flatMap(({ balls }) => balls.map(({ eventId }) => eventId));
  const ball = findBall(match, ids[number - 1] ?? '');
  if (!ball) throw new Error('no such ball');
  return ball;
}

function correctRuns(match: MatchState, number: number, runs: number) {
  const ball = ballAt(match, number);
  const { delivery } = ball.event.payload;
  return planCorrection(match, ball, {
    delivery: createBall(delivery, { kind: 'normal', runs }, match.rules),
  });
}

const facing = (match?: MatchState) =>
  match && latest(match).balls.map(({ delivery }) => delivery.batter);

describe('correcting the runs', () => {
  it('swaps the batters for the rest of the over', () => {
    const match = score(underWay(), 4, 0, 0);
    const plan = correctRuns(match, 1, 1);
    expect(facing(plan?.next)).toEqual(['h1', 'h2', 'h2']);
    expect(plan?.swapped).toHaveLength(2);
    expect(plan && latest(plan.next).state.ends).toEqual({ striker: 'h2', nonStriker: 'h1' });
    expect(plan && listChanges(match, plan.next)).toEqual([
      { player: null, was: '4/0', is: '1/0' },
      { player: 'h1', was: '4 (3)', is: '1 (1)' },
      { player: 'h2', was: '0 (0)', is: '0 (2)' },
      { player: 'a11', was: '0/4', is: '0/1' },
    ]);
  });

  it('leaves the next over alone', () => {
    const match = score(underWay(), ...dots(5), 4, 0);
    expect(correctRuns(match, 6, 1)?.swapped).toEqual([]);
  });

  it('leaves the balls alone if the scorer had swapped the ends by hand', () => {
    const match = score(underWay(), 4, { batter: 'h2', nonStriker: 'h1' });
    const plan = correctRuns(match, 1, 1);
    expect(facing(plan?.next)).toEqual(['h1', 'h2']);
    expect(plan?.swapped).toEqual([]);
  });

  it('stops at a wicket, where the scorer saw who was out', () => {
    const match = score(underWay(), 4, 0, wicket());
    expect(correctRuns(match, 1, 1)?.swapped).toHaveLength(1);
  });

  it('also works in an innings that is over, and moves the target', () => {
    const rules = { oversPerInnings: 5, maxOversPerBowler: null };
    const match = record(score(underWay(rules), 4, ...dots(29)), secondInnings);
    const plan = correctRuns(match, 1, 6);
    expect(plan && latest(plan.next).state.target).toBe(7);
  });
});

describe('correcting a wicket', () => {
  it('that did not happen keeps the first batter in', () => {
    const match = record(score(underWay(), 0), {
      type: 'delivery_recorded',
      payload: {
        delivery: {
          batter: 'h1',
          nonStriker: 'h2',
          bowler: 'a11',
          batterRuns: 0,
          extras: {},
          dismissals: [{ kind: 'bowled', playerOut: 'h1', fielders: [] }],
        },
        incomingBatter: 'h3',
      },
    });
    const plan = correctRuns(score(match, 0, 1), 2, 0);
    expect(facing(plan?.next)).toEqual(['h1', 'h1', 'h1', 'h1']);
    expect(plan && latest(plan.next).state.wickets).toBe(0);
  });

  /** The first ball was in fact a wicket. */
  function missedWicket(match: MatchState, incomingBatter: string) {
    const ball = ballAt(match, 1);
    const answers = {
      how: 'bowled',
      kind: 'normal',
      runs: 0,
      playerOut: 'h1',
      fielder: null,
    } as const;
    const delivery = createWicket(ball.event.payload.delivery, answers, match.rules);
    return planCorrection(match, ball, { delivery, incomingBatter });
  }

  it('that was missed brings in the next batter for the balls after it', () => {
    const plan = missedWicket(score(underWay(), 0, 2), 'h3');
    expect(facing(plan?.next)).toEqual(['h1', 'h3']);
  });

  it('is refused when later balls contradict it', () => {
    expect(missedWicket(score(underWay(), 0, 2), 'h2')).toBeNull();
  });
});

describe('correcting the players', () => {
  it('changes the bowler of the whole over', () => {
    const match = score(underWay(), 1, 2, ...dots(4));
    const ball = ballAt(match, 2);
    const { delivery } = ball.event.payload;
    const plan = planCorrection(
      match,
      ball,
      withCrease(ball.event.payload, { ...delivery, bowler: 'a5' }),
    );
    expect(plan && latest(plan.next).state).toMatchObject({
      previousBowlers: ['a5'],
      bowlers: [{ player: 'a5', runs: 3, legalBalls: 6 }],
    });
  });

  it('gives a wicket to the batter and the bowler who were there', () => {
    const crease = { batter: 'h2', nonStriker: 'h1', bowler: 'a5' };
    const caught = (kind: 'caught' | 'caught and bowled' | 'run out', fielder: string) => ({
      delivery: {
        ...{ batter: 'h1', nonStriker: 'h2', bowler: 'a11', batterRuns: 0, extras: {} },
        dismissals: [{ kind, playerOut: 'h1', fielders: [fielder] }],
      },
    });
    const after = (ball: ReturnType<typeof caught>) =>
      withCrease(ball, crease).delivery.dismissals[0];
    expect(after(caught('caught and bowled', 'a11'))).toMatchObject({
      playerOut: 'h2',
      fielders: ['a5'],
    });
    expect(after(caught('caught', 'a5'))?.kind).toBe('caught and bowled');
    expect(after(caught('caught', 'a1'))?.kind).toBe('caught');
    expect(after(caught('run out', 'a1'))?.playerOut).toBe('h1');
  });
});

it('finds only balls', () => {
  const match = score(underWay(), 1);
  expect(findBall(match, 'e2')).toBeNull();
  expect(findBall(match, 'nothing')).toBeNull();
});
