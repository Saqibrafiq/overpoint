import { describe, expect, it } from 'vitest';
import {
  dots,
  latest,
  matchStarted,
  record,
  score,
  secondInnings,
  underWay,
  wicket,
} from '../testing/match';
import { foldEvents } from './fold';
import type { MatchState } from './state';

const state = (match: MatchState) => latest(match).state;
const short = { oversPerInnings: 5, maxOversPerBowler: null };
/** Five overs without a wicket, all runs off the first ball. */
const batted = (runs: number) => score(underWay(short), runs, ...dots(29));
const chasing = (runs: number) => record(batted(runs), secondInnings);

describe('results', () => {
  it('is won by wickets as soon as the target is reached, even mid-over', () => {
    const match = score(chasing(4), 1, wicket(), 4);

    expect(state(match)).toMatchObject({ end: 'target', completedOvers: 0 });
    expect(match.outcome).toEqual({ type: 'win', winner: 'away', by: 'wickets', margin: 9 });
  });

  it('is won by runs, or tied', () => {
    expect(score(chasing(4), ...dots(30)).outcome).toEqual({
      type: 'win',
      winner: 'home',
      by: 'runs',
      margin: 4,
    });
    expect(score(chasing(4), 4, ...dots(29)).outcome).toEqual({
      type: 'tie',
      superOverWinner: null,
    });
  });

  it('can be ended by the scorer', () => {
    const abandoned = record(underWay(), { type: 'match_ended', payload: { winner: null } });
    expect(abandoned.outcome).toEqual({ type: 'no-result' });
    const awarded = record(underWay(), { type: 'match_ended', payload: { winner: 'away' } });
    expect(awarded.outcome).toEqual({ type: 'awarded', winner: 'away' });

    const reason = foldEvents([
      ...abandoned.events,
      { id: 'next', sequence: 4, type: 'penalty_runs', payload: { team: 'home', runs: 5 } },
    ]);
    expect(reason).toMatchObject({ error: { reason: 'match-complete' } });
  });

  it('stays open when play stopped during the chase', () => {
    const match = record(chasing(4), { type: 'innings_ended', payload: { reason: 'ended-early' } });
    expect(match.outcome).toBeNull();
  });
});

describe('penalty runs', () => {
  const penalty = (team: 'home' | 'away', runs = 5) =>
    ({ type: 'penalty_runs', payload: { team, runs } }) as const;

  it('go to the innings the team has batted, or will bat', () => {
    const match = record(underWay(short), penalty('home'), penalty('away'));
    expect(state(match).runs).toBe(5);

    const chase = record(score(match, ...dots(30)), secondInnings);
    expect(state(chase)).toMatchObject({ runs: 5, target: 6 });
  });

  it('raise the target, also one that rain has set', () => {
    expect(state(record(chasing(4), penalty('home'))).target).toBe(10);
    expect(state(record(batted(4), penalty('home'), secondInnings)).target).toBe(10);

    const revised = { oversPerInnings: 5, maxOversPerBowler: null, target: 3 };
    const match = record(batted(4), { type: 'overs_reduced', payload: revised }, penalty('home'));
    expect(state(record(match, secondInnings)).target).toBe(8);
  });

  it('help the chasing team without moving the target, and can win the match', () => {
    const match = record(chasing(6), penalty('away'));
    expect(state(match)).toMatchObject({ runs: 5, target: 7 });
    expect(record(match, penalty('away')).outcome).toMatchObject({ winner: 'away', margin: 10 });
  });

  it('have to be a whole number of runs', () => {
    const { events } = underWay();
    for (const runs of [0, 2.5]) {
      const result = foldEvents([...events, { id: 'p', sequence: 3, ...penalty('home', runs) }]);
      expect(result).toMatchObject({ error: { reason: 'invalid-run-count' } });
    }
  });
});

describe('reduced overs', () => {
  const reduce = (
    oversPerInnings: number,
    target?: number,
    maxOversPerBowler: number | null = null,
  ) =>
    ({
      type: 'overs_reduced',
      payload: { oversPerInnings, maxOversPerBowler, ...(target !== undefined && { target }) },
    }) as const;
  const refused = (match: MatchState, event: ReturnType<typeof reduce>) => {
    const result = foldEvents([...match.events, { id: 'next', sequence: 99, ...event }]);
    return result.ok ? null : result.error.reason;
  };

  it('shorten the innings in progress and the next one', () => {
    const match = score(record(score(underWay(short), ...dots(6)), reduce(2, undefined, 1)), 3);
    expect(state(match).rules).toMatchObject({ maxOvers: 2, maxOversPerBowler: 1 });

    const chase = record(score(match, ...dots(5)), secondInnings);
    expect(state(chase)).toMatchObject({ target: 4, rules: { maxOvers: 2 } });
  });

  it('can apply before the match begins', () => {
    const match = record(null, matchStarted(short), reduce(3));
    expect(match.rules.oversPerInnings).toBe(3);
  });

  it('can end the innings at once', () => {
    expect(state(record(score(underWay(short), ...dots(6)), reduce(1))).end).toBe('overs');
  });

  it('set a new target between the innings or during the chase', () => {
    const between = record(batted(6), reduce(3, 5), secondInnings);
    expect(state(between)).toMatchObject({ target: 5, rules: { maxOvers: 3 } });
    expect(score(between, 4, ...dots(17)).outcome).toEqual({ type: 'tie', superOverWinner: null });

    const during = record(score(chasing(6), 4), reduce(3, 4));
    expect(during.outcome).toMatchObject({ winner: 'away', by: 'wickets' });
    expect(state(record(score(chasing(6), 4), reduce(3))).target).toBe(7);
  });

  it.each([
    ['more overs than before', reduce(6), 'invalid-overs'],
    ['fewer overs than were begun', reduce(1), 'invalid-overs'],
    ['half an over', reduce(2.5), 'invalid-overs'],
    ['no overs for a bowler', reduce(3, undefined, 0), 'invalid-overs'],
    ['a target during the first innings', reduce(3, 20), 'invalid-target'],
  ])('refuse %s', (_name, event, reason) => {
    expect(refused(score(underWay(short), ...dots(7)), event)).toBe(reason);
  });

  it('refuse a target that is no number of runs, or comes before the match', () => {
    expect(refused(batted(4), reduce(3, 0))).toBe('invalid-target');
    expect(refused(batted(4), reduce(3, 4.5))).toBe('invalid-target');
    expect(refused(record(null, matchStarted(short)), reduce(3, 4))).toBe('invalid-target');
    expect(refused(record(null, matchStarted(short)), reduce(0))).toBe('invalid-overs');
  });
});

describe('an empty match', () => {
  it('has no state', () => {
    expect(foldEvents([])).toEqual({ ok: true, value: null });
  });
});
