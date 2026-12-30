import { describe, expect, it } from 'vitest';
import type { Delivery } from '../delivery/delivery';
import {
  dots,
  firstInnings,
  latest,
  matchStarted,
  nextBall,
  numbered,
  record,
  refusal,
  score,
  secondInnings,
  underWay,
  wicket,
  wickets,
} from '../testing/match';
import { canApply } from './can-apply';

const lock = { type: 'scoring_lock_transferred', payload: { deviceId: 'phone' } } as const;

describe('order of events', () => {
  const match = underWay();

  it('accepts only the next number', () => {
    const event = numbered(match, nextBall(match));

    expect(canApply(match, { ...event, sequence: 5 })).toEqual({
      ok: false,
      error: { eventId: 'e3', reason: 'out-of-order' },
    });
    expect(canApply(match, event).ok).toBe(true);
  });

  it('recognises an event that was already added', () => {
    const [first] = match.events;
    expect(first && canApply(match, first)).toMatchObject({
      error: { reason: 'duplicate-event' },
    });
  });

  it('needs a match and an innings first', () => {
    expect(refusal(null, firstInnings)).toBe('match-not-started');
    expect(refusal(null, lock)).toBe('match-not-started');
    expect(refusal(match, matchStarted())).toBe('match-already-started');
    expect(refusal(record(null, matchStarted()), nextBall(match))).toBe('innings-not-started');
  });

  it('accepts a new scoring device at any time without changing the score', () => {
    const { events, ...before } = score(match, 4);
    expect(record({ events, ...before }, lock)).toMatchObject(before);
  });
});

describe('match setup', () => {
  it.each([
    ['too many players', { home: 12 }, 'invalid-lineups'],
    ['a single player', { away: 1 }, 'invalid-lineups'],
    ['impossible rules', { oversPerInnings: 60 }, 'invalid-rules'],
    ['a team that is two players short', { away: 9 }, null],
  ])('checks %s', (_name, setup, reason) => {
    expect(refusal(null, matchStarted(setup))).toBe(reason);
  });

  it('refuses a player who is in both teams', () => {
    const { type, payload } = matchStarted();
    const lineups = { ...payload.lineups, away: ['h1', 'a2'] };
    expect(refusal(null, { type, payload: { ...payload, lineups } })).toBe('invalid-lineups');
  });

  it('follows the toss', () => {
    const { type, payload } = matchStarted();
    const toss = { winner: 'home', decision: 'bowl' } as const;
    const match = record(null, { type, payload: { ...payload, toss } });

    expect(refusal(match, firstInnings)).toBe('wrong-team-batting');
    expect(refusal(match, secondInnings)).toBeNull();
  });

  it.each([
    [{ striker: 'a3' }, 'player-not-in-team'],
    [{ bowler: 'h3' }, 'player-not-in-team'],
    [{ nonStriker: 'h1' }, 'same-player-at-both-ends'],
  ])('refuses openers %o', (changes, reason) => {
    const openers = { batting: 'home', striker: 'h1', nonStriker: 'h2', bowler: 'a11' } as const;
    const start = { type: 'innings_started', payload: { ...openers, ...changes } } as const;
    expect(refusal(record(null, matchStarted()), start)).toBe(reason);
  });

  it('starts the next innings only when the one before is over', () => {
    expect(refusal(underWay(), secondInnings)).toBe('innings-in-progress');
  });
});

describe('impossible balls', () => {
  const caught = (fielders: string[]) => ({
    dismissals: [{ kind: 'caught', playerOut: 'h1', fielders }] as const,
  });
  const runOut = { kind: 'run out', playerOut: 'h2', fielders: [] } as const;
  const bowled = { kind: 'bowled', playerOut: 'h1', fielders: [] } as const;

  it.each<[string, Partial<Delivery>, string | null]>([
    ['a catch without a fielder', caught([]), 'fielder-missing'],
    ['a catch by a substitute', caught(['someone-else']), null],
    ['a catch by a batter of the same team', caught(['h7']), 'player-not-in-team'],
    ['runs with a catch', { ...caught(['a3']), batterRuns: 1 }, 'runs-with-dismissal'],
    ['runs with a run-out', { dismissals: [runOut], batterRuns: 1 }, null],
    [
      'a stumping without a wicketkeeper',
      { dismissals: [{ ...bowled, kind: 'stumped' }] },
      'fielder-missing',
    ],
    [
      'the non-striker bowled',
      { dismissals: [{ ...bowled, playerOut: 'h2' }] },
      'impossible-dismissal',
    ],
    ['two wickets', { dismissals: [bowled, runOut] }, 'impossible-dismissal'],
    [
      'a retirement as part of a ball',
      { dismissals: [{ ...bowled, kind: 'retired hurt' }] },
      'impossible-dismissal',
    ],
    [
      'a wicket the Laws rule out',
      { extras: { wides: 1 }, dismissals: [bowled] },
      'impossible-dismissal',
    ],
    ['a bowler from the batting team', { bowler: 'h5' }, 'player-not-in-team'],
    ['an unknown batter', { batter: 'nobody' }, 'player-not-in-team'],
    ['a batter who is not in yet', { batter: 'h5' }, 'not-at-the-crease'],
    ['swapped ends', { batter: 'h2', nonStriker: 'h1' }, null],
    ['a missing non-striker', { nonStriker: null }, 'non-striker-missing'],
    ['negative runs', { batterRuns: -1 }, 'invalid-run-count'],
  ])('checks %s', (_name, changes, reason) => {
    const match = underWay();
    expect(refusal(match, nextBall(match, changes))).toBe(reason);
  });

  it('follows the club rules for extras', () => {
    const match = underWay({ wideRuns: 2, noBallRuns: 2 });
    const extras = (kinds: Delivery['extras']) =>
      refusal(match, nextBall(match, { extras: kinds }));

    expect(extras({ wides: 1 })).toBe('impossible-extras');
    expect(extras({ wides: 3 })).toBeNull();
    expect(extras({ noBalls: 1 })).toBe('impossible-extras');
    expect(extras({ noBalls: 2, byes: 1 })).toBeNull();
  });

  it('allows a stumping off a wide, but no runs with it', () => {
    const match = underWay();
    const stumped = {
      dismissals: [{ kind: 'stumped', playerOut: 'h1', fielders: ['a1'] }],
    } as const;
    const off = (wides: number) =>
      refusal(match, nextBall(match, { ...stumped, extras: { wides } }));

    expect(off(1)).toBeNull();
    expect(off(2)).toBe('runs-with-dismissal');
  });

  it('refuses an eleventh wicket', () => {
    const match = score(underWay(), ...wickets(9));
    const allOut = score(match, wicket());

    expect(latest(allOut).state).toMatchObject({ end: 'all-out', wickets: 10 });
    expect(refusal(allOut, nextBall(match))).toBe('innings-complete');
  });

  it('refuses a batter who is already out', () => {
    const match = score(underWay(), wicket());
    expect(refusal(match, nextBall(match, { batter: 'h1' }))).toBe('batter-already-out');
  });
});

describe('bowlers', () => {
  const match = underWay();
  const bowl = (state: typeof match, bowler: string) => refusal(state, nextBall(state, { bowler }));

  it('have to finish their over', () => {
    expect(bowl(match, 'a10')).toBe('bowler-not-finished');
    expect(bowl(score(match, 0), 'a10')).toBe('bowler-not-finished');
  });

  it('cannot bowl two overs in a row', () => {
    const afterOver = score(match, ...dots(6));
    expect(bowl(afterOver, 'a11')).toBe('consecutive-overs');
    expect(bowl(afterOver, 'a10')).toBeNull();
    expect(bowl(score(afterOver, ...dots(6)), 'a11')).toBeNull();
  });

  it('cannot bowl more than their share, if there is a limit', () => {
    const limited = score(underWay({ maxOversPerBowler: 1 }), ...dots(12));
    expect(bowl(limited, 'a11')).toBe('bowler-limit-reached');

    const unlimited = score(underWay({ maxOversPerBowler: null }), ...dots(12));
    expect(bowl(unlimited, 'a11')).toBeNull();
  });

  it('can be relieved by someone who may bowl', () => {
    const relief = (state: typeof match, player: string, replacement: string) =>
      refusal(state, { type: 'player_replaced', payload: { team: 'away', player, replacement } });
    const secondOver = score(match, ...dots(7));

    expect(relief(secondOver, 'a10', 'a11')).toBe('consecutive-overs');
    expect(relief(secondOver, 'a10', 'a9')).toBeNull();
    const both = record(secondOver, {
      type: 'player_replaced',
      payload: { team: 'away', player: 'a10', replacement: 'a9' },
    });
    expect(relief(both, 'a9', 'a10')).toBeNull();
  });
});
