import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { clubRulePresets } from '@/domain/match/club-rules';
import { matchSchema } from './schemas';

const match = {
  teamId: randomUUID(),
  opponentName: ' Lions  CC ',
  startsAt: '2026-06-01T11:00:00+02:00',
  ground: '',
  competition: null,
  visibility: 'public',
  rules: clubRulePresets.t20,
  home: [randomUUID(), randomUUID()],
  away: ['Sam', '', null],
};
const isValid = (change: object) => matchSchema.safeParse({ ...match, ...change }).success;

describe('a match', () => {
  it('is tidied, and opponents without a name stay placeholders', () => {
    expect(matchSchema.parse(match)).toMatchObject({
      opponentName: 'Lions CC',
      ground: null,
      away: ['Sam', null, null],
    });
  });

  it('can be saved before the line-ups are known', () => {
    expect(isValid({ home: [], away: [] })).toBe(true);
  });

  it.each([
    ['the same player twice', { home: [match.teamId, match.teamId] }],
    ['more players than the rules allow', { away: Array.from({ length: 12 }, () => null) }],
    ['rules outside the limits', { rules: { ...match.rules, oversPerInnings: 60 } }],
    ['three runs for a wide', { rules: { ...match.rules, wideRuns: 3 } }],
    ['a time without a time zone', { startsAt: '2026-06-01T11:00' }],
    ['no opponent', { opponentName: ' ' }],
  ])('is refused with %s', (_name, change) => {
    expect(isValid(change)).toBe(false);
  });
});
