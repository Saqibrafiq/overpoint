import { describe, expect, it } from 'vitest';
import { firstInnings, matchStarted, nextBall, record, underWay } from '@/domain/testing/match';
import { addEvents, fitsSetup, statusOf } from './check-events';

const played = record(underWay(), nextBall(underWay())).events;

describe('addEvents', () => {
  it('goes on from the stored events', () => {
    const result = addEvents(played.slice(0, 1), played.slice(1));
    expect(result).toMatchObject({ ok: true, value: { events: played } });
  });

  it('refuses a ball that is not possible, and everything after it', () => {
    const [start, , ball] = played;
    if (!start || !ball) throw new Error('no events');
    const early = { ...ball, sequence: 2 };
    expect(addEvents([start], [early, ball])).toEqual({
      ok: false,
      error: { eventId: ball.id, reason: 'innings-not-started' },
    });
  });
});

describe('statusOf', () => {
  const abandoned = record(underWay(), { type: 'match_ended', payload: { winner: null } });
  const awarded = record(underWay(), { type: 'match_ended', payload: { winner: 'home' } });

  it.each([
    ['scheduled', null],
    ['live', record(null, matchStarted(), firstInnings)],
    ['abandoned', abandoned],
    ['completed', awarded],
  ])('is %s', (status, match) => {
    expect(statusOf(match)).toBe(status);
  });
});

describe('fitsSetup', () => {
  const { payload } = matchStarted();
  const { home, away } = payload.lineups;

  it('ignores the order in which the database returns the details', () => {
    const rules = Object.fromEntries(Object.entries(payload.rules).toReversed());
    const setup = { ...payload, rules: rules as unknown as typeof payload.rules };
    expect(fitsSetup(payload, setup)).toBe(true);
  });

  it.each([
    ['toss', { toss: null }],
    ['winner of the toss', { toss: { ...payload.toss, winner: 'away' as const } }],
    ['rules', { rules: { ...payload.rules, freeHit: !payload.rules.freeHit } }],
    ['players', { lineups: { home, away: away.slice(1) } }],
  ])('notices another %s', (_name, change) => {
    expect(fitsSetup(payload, { ...payload, ...change })).toBe(false);
  });
});
