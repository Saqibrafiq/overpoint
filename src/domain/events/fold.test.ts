import { describe, expect, it } from 'vitest';
import {
  dots,
  latest,
  nextBall,
  record,
  refusal,
  score,
  underWay,
  wicket,
  wickets,
} from '../testing/match';
import { foldEvents } from './fold';
import type { MatchState } from './state';
import type { EventPayloads } from './events';

const state = (match: MatchState) => latest(match).state;

describe('wides and no-balls', () => {
  it('add their runs without using a ball, and change the strike for what was run', () => {
    const wides = score(underWay(), { extras: { wides: 2 } });
    expect(state(wides)).toMatchObject({
      runs: 2,
      currentOver: { legalBalls: 0 },
      ends: { striker: 'h2' },
    });

    const noBall = score(underWay(), { extras: { noBalls: 1 }, batterRuns: 4 });
    expect(state(noBall)).toMatchObject({ runs: 5, ends: { striker: 'h1' } });
    expect(state(noBall).batters[0]).toMatchObject({ runs: 4, balls: 1 });
  });

  it('can be worth two runs, which are not run', () => {
    const match = score(underWay({ wideRuns: 2, noBallRuns: 2 }), { extras: { wides: 2 } });
    expect(state(match).ends.striker).toBe('h1');

    const run = score(match, { extras: { wides: 3 } }, { extras: { noBalls: 2 }, batterRuns: 1 });
    expect(state(run)).toMatchObject({ runs: 8, ends: { striker: 'h1' } });
  });

  it('count as a ball of the over when wides are not bowled again', () => {
    const match = score(underWay({ rebowlWides: false }), { extras: { wides: 1 } }, ...dots(5));

    expect(state(match)).toMatchObject({ completedOvers: 1, currentOver: { legalBalls: 0 } });
    expect(state(match).bowlers[0]).toMatchObject({ legalBalls: 6, wides: 1 });
    const noBall = score(underWay({ rebowlWides: false }), { extras: { noBalls: 1 } });
    expect(state(noBall).currentOver.legalBalls).toBe(0);
  });
});

describe('free hits', () => {
  const noBall = { extras: { noBalls: 1 } };
  const attempt = (match: MatchState, changes: ReturnType<ReturnType<typeof wicket>>) =>
    foldEvents([...match.events, { id: 'next', sequence: 99, ...nextBall(match, changes) }]);

  it('follow a no-ball and last until a fair ball', () => {
    const match = score(underWay(), noBall);
    expect(state(match).isFreeHit).toBe(true);
    expect(state(score(match, { extras: { wides: 1 } })).isFreeHit).toBe(true);
    expect(state(score(match, noBall)).isFreeHit).toBe(true);
    expect(state(score(match, 0)).isFreeHit).toBe(false);
    expect(state(score(underWay(), { extras: { wides: 1 } })).isFreeHit).toBe(false);
  });

  it('allow a run-out but no other wicket', () => {
    const match = score(underWay(), noBall);
    expect(attempt(match, wicket('bowled')(match))).toMatchObject({
      error: { reason: 'not-out-on-free-hit' },
    });
    expect(attempt(match, wicket('run out')(match)).ok).toBe(true);
  });

  it('can be switched off', () => {
    const match = score(underWay({ freeHit: false }), noBall);
    expect(state(match).isFreeHit).toBe(false);
    expect(attempt(match, wicket('bowled')(match)).ok).toBe(true);
  });
});

describe('byes, leg byes and run-outs', () => {
  it('gives byes and leg byes to the team only', () => {
    const match = score(underWay(), { extras: { byes: 1 } }, { extras: { legByes: 2 } });

    expect(state(match)).toMatchObject({ runs: 3, ends: { striker: 'h2' } });
    expect(state(match).bowlers[0]).toMatchObject({ runs: 0, legalBalls: 2 });
  });

  it.each([
    ['a wide', { extras: { wides: 1 } }, [1, 0]],
    ['a no-ball', { extras: { noBalls: 1 }, batterRuns: 1 }, [2, 0]],
    ['a leg bye', { extras: { legByes: 1 } }, [1, 1]],
    ['a run off the bat', { batterRuns: 1 }, [1, 1]],
  ])('counts a run-out off %s and the runs before it', (_name, ball, [runs, legalBalls]) => {
    const dismissals = [{ kind: 'run out', playerOut: 'h2', fielders: [] }] as const;
    const match = score(underWay(), { ...ball, dismissals });

    expect(state(match)).toMatchObject({ runs, wickets: 1, currentOver: { legalBalls } });
    expect(state(match).bowlers[0]?.wickets).toBe(0);
  });
});

describe('batters coming and going', () => {
  const retired = (payload: EventPayloads['batter_retired']) =>
    ({ type: 'batter_retired', payload }) as const;
  const hurt = (batter: string, incomingBatter: string) =>
    retired({ batter, kind: 'retired hurt', incomingBatter });

  it('puts the incoming batter at the empty end', () => {
    const match = underWay();
    const { payload } = nextBall(match, wicket()(match));
    const out = record(match, {
      type: 'delivery_recorded',
      payload: { ...payload, incomingBatter: 'h7' },
    });

    expect(state(out).ends).toEqual({ striker: 'h7', nonStriker: 'h2' });
  });

  it('takes only players from the batting team', () => {
    const match = underWay();
    const { payload } = nextBall(match, wicket()(match));
    const ball = { ...payload, incomingBatter: 'a4' };

    expect(refusal(match, { type: 'delivery_recorded', payload: ball })).toBe('player-not-in-team');
    expect(refusal(match, hurt('h1', 'a4'))).toBe('player-not-in-team');
    expect(refusal(match, hurt('h5', 'h6'))).toBe('not-at-the-crease');
  });

  it('lets a batter who retired hurt come back', () => {
    const match = score(record(score(underWay(), 2), hurt('h1', 'h3')), 1);
    expect(state(match)).toMatchObject({ wickets: 0, fallOfWickets: [] });

    const back = score(record(match, hurt('h3', 'h1')), 0, 4);
    expect(state(back).batters.find(({ player }) => player === 'h1')).toMatchObject({ runs: 2 });
  });

  it('counts a batter who retired out as a wicket, which can end the innings', () => {
    const nine = score(underWay(), ...wickets(9), 1);
    const batter = state(nine).ends.striker ?? '';
    const match = record(nine, retired({ batter, kind: 'retired out' }));

    expect(state(match)).toMatchObject({ wickets: 10, end: 'all-out' });
    expect(state(match).fallOfWickets.at(-1)).toMatchObject({ player: batter, runs: 1 });
    expect(latest(match).balls).toHaveLength(10);
  });

  it('continues with one batter only where last man stands', () => {
    const match = score(underWay({ lastManStands: true, home: 6 }), ...wickets(5));
    expect(state(match).end).toBeNull();

    const alone = score(match, 1, 2);
    expect(state(alone)).toMatchObject({ runs: 3, ends: { striker: 'h2', nonStriker: null } });
    expect(state(alone).partnerships.at(-1)).toEqual({ batters: ['h2'], runs: 3, balls: 2 });
    expect(state(score(alone, wicket())).end).toBe('all-out');
    expect(state(score(underWay({ home: 6 }), ...wickets(5))).end).toBe('all-out');
  });

  it('is all out early when a team is short of players', () => {
    const match = score(underWay({ home: 8 }), ...wickets(7));
    expect(state(match)).toMatchObject({ end: 'all-out', completedOvers: 1 });
  });
});

describe('replacements', () => {
  const replace = (team: 'home' | 'away', player: string, replacement: string) =>
    ({ type: 'player_replaced', payload: { team, player, replacement } }) as const;

  it('lets someone else finish the over', () => {
    const match = score(record(score(underWay(), 0, 0), replace('away', 'a11', 'a10')), ...dots(4));

    expect(state(match).completedOvers).toBe(1);
    expect(state(match).previousBowlers).toEqual(['a11', 'a10']);
    expect(state(match).bowlers.map(({ legalBalls }) => legalBalls)).toEqual([2, 4]);
    expect(match.lineups.away).toHaveLength(11);
  });

  it('forgets a bowler who was replaced before the first ball', () => {
    const match = score(record(underWay(), replace('away', 'a11', 'a10')), ...dots(6));

    expect(state(match).previousBowlers).toEqual(['a10']);
    expect(state(match).bowlers).toMatchObject([{ player: 'a10', maidens: 1 }]);
  });

  it('gives a substitute the place in the team and at the crease', () => {
    const match = record(score(underWay(), 1), replace('home', 'h1', 'sub'));

    expect(match.lineups.home[0]).toBe('sub');
    expect(state(match).ends).toEqual({ striker: 'h2', nonStriker: 'sub' });
    expect(state(match).batters[0]?.dismissal?.kind).toBe('retired hurt');
  });

  it('can happen between the innings, or to someone in the field', () => {
    const ended = record(underWay(), { type: 'innings_ended', payload: { reason: 'ended-early' } });
    expect(record(ended, replace('away', 'a3', 'sub')).lineups.away[2]).toBe('sub');
    expect(record(underWay(), replace('away', 'a3', 'sub')).lineups.away[2]).toBe('sub');
  });

  it.each([
    [replace('home', 'a1', 'sub'), 'player-not-in-team'],
    [replace('home', 'h1', 'a1'), 'player-already-playing'],
    [replace('home', 'h1', 'h1'), 'player-already-playing'],
    [replace('home', 'h1', 'h2'), 'same-player-at-both-ends'],
    [replace('home', 'h5', 'h6'), 'nothing-to-replace'],
    [replace('away', 'a5', 'a6'), 'nothing-to-replace'],
  ])('refuses %o', (event, reason) => {
    const { events } = underWay();
    expect(foldEvents([...events, { id: 'next', sequence: 3, ...event }])).toEqual({
      ok: false,
      error: { eventId: 'next', reason },
    });
  });
});
