import { describe, expect, it } from 'vitest';
import { areValidRules, clubRulePresets, toInningsRules } from './club-rules';

const { t20, overs40, overs50 } = clubRulePresets;

describe('club rules', () => {
  it.each([t20, overs40, overs50])('has a valid preset for $oversPerInnings overs', (rules) => {
    expect(areValidRules(rules)).toBe(true);
    expect(rules.maxOversPerBowler).toBe(rules.oversPerInnings / 5);
  });

  it.each([
    ['5 overs', { oversPerInnings: 5 }, true],
    ['4 overs', { oversPerInnings: 4, maxOversPerBowler: 1 }, false],
    ['51 overs', { oversPerInnings: 51 }, false],
    ['half an over', { oversPerInnings: 20.5 }, false],
    ['six a side', { playersPerSide: 6 }, true],
    ['five a side', { playersPerSide: 5 }, false],
    ['twelve a side', { playersPerSide: 12 }, false],
    ['no bowler limit', { maxOversPerBowler: null }, true],
    ['a limit of no overs', { maxOversPerBowler: 0 }, false],
    ['a limit above the length of the innings', { maxOversPerBowler: 21 }, false],
  ])('checks %s', (_name, changes, valid) => {
    expect(areValidRules({ ...t20, ...changes })).toBe(valid);
  });

  it('ends an innings one wicket short of the players, unless the last one may go on alone', () => {
    expect(toInningsRules(t20, 11).maxWickets).toBe(10);
    expect(toInningsRules(t20, 9).maxWickets).toBe(8);
    expect(toInningsRules({ ...t20, lastManStands: true }, 9).maxWickets).toBe(9);
  });
});
