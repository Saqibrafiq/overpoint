import { describe, expect, it } from 'vitest';
import type { MatchEvent } from '@/domain/events/events';
import { clubRulePresets } from '@/domain/match/club-rules';
import { matchEventSchema } from './schema';

const id = '01JGC5V3ZK8Y4T0N2M6R9QXWAB';
const delivery = {
  batter: 'p1',
  nonStriker: null,
  bowler: 'p9',
  batterRuns: 4,
  extras: { noBalls: 1 },
  dismissals: [],
};
const ball = { delivery, shot: { x: 0.5, y: -0.5 } };

const drafts = [
  {
    type: 'match_started',
    payload: {
      rules: clubRulePresets.t20,
      lineups: { home: ['p1', 'p2'], away: ['p8', 'p9'] },
      toss: { winner: 'home', decision: 'bat' },
    },
  },
  {
    type: 'innings_started',
    payload: { batting: 'home', striker: 'p1', nonStriker: 'p2', bowler: 'p9' },
  },
  { type: 'delivery_recorded', payload: ball },
  { type: 'delivery_corrected', payload: { corrections: [{ eventId: id, ball }] } },
  { type: 'delivery_undone', payload: { eventId: id } },
  { type: 'batter_retired', payload: { batter: 'p1', kind: 'retired hurt' } },
  { type: 'player_replaced', payload: { team: 'home', player: 'p1', replacement: 'p3' } },
  { type: 'penalty_runs', payload: { team: 'home', runs: 5 } },
  { type: 'overs_reduced', payload: { oversPerInnings: 10, maxOversPerBowler: 2, target: 80 } },
  { type: 'innings_ended', payload: { reason: 'all-out' } },
  { type: 'match_ended', payload: { winner: null } },
  { type: 'scoring_lock_transferred', payload: { deviceId: 'phone' } },
] as const;

const stored = (draft: { type: string; payload: unknown }) => ({
  ...draft,
  id,
  sequence: 1,
  version: 1,
});

describe('matchEventSchema', () => {
  it.each(drafts)('reads $type unchanged, ready for the domain', (draft) => {
    const event = stored(draft);
    const parsed: MatchEvent = matchEventSchema.parse(event);
    expect(parsed).toEqual(event);
  });

  it.each([
    ['a version from the future', { version: 2 }],
    ['an id that is no ULID', { id: '42' }],
    ['a sequence that starts at zero', { sequence: 0 }],
    ['an unknown type', { type: 'streaker' }],
    ['a player name in place of an id', { payload: { eventId: 'Asha Rao' } }],
    ['details that do not belong there', { payload: { eventId: id, note: 'Asha Rao' } }],
  ])('refuses %s', (_name, changes) => {
    const event = { ...stored({ type: 'delivery_undone', payload: { eventId: id } }), ...changes };
    expect(matchEventSchema.safeParse(event).success).toBe(false);
  });

  it('refuses player names in a ball', () => {
    const named = { delivery: { ...delivery, batter: 'Asha Rao' } };
    const event = stored({ type: 'delivery_recorded', payload: named });
    expect(matchEventSchema.safeParse(event).success).toBe(false);
  });
});
