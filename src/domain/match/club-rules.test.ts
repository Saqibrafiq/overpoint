import { describe, expect, it } from 'vitest';
import {
  areValidRules,
  clubRulePresets,
  findPreset,
  toInningsRules,
  withOvers,
} from './club-rules';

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

  it('recognises a preset, until any rule changes', () => {
    expect(findPreset({ ...overs40 })).toBe('overs40');
    expect(findPreset({ ...overs40, freeHit: false })).toBeUndefined();
  });

  it.each([
    ['a fifth, rounded up', { from: t20.maxOversPerBowler, overs: 32, to: 7 }],
    ['another limit', { from: 6, overs: 32, to: 6 }],
    ['another limit, down to the length', { from: 6, overs: 5, to: 5 }],
    ['no limit', { from: null, overs: 5, to: null }],
  ])('keeps %s when the length changes', (_name, { from, overs, to }) => {
    expect(withOvers({ ...t20, maxOversPerBowler: from }, overs)).toEqual({
      ...t20,
      oversPerInnings: overs,
      maxOversPerBowler: to,
    });
  });

  it('ends an innings one wicket short of the players, unless the last one may go on alone', () => {
    expect(toInningsRules(t20, 11).maxWickets).toBe(10);
    expect(toInningsRules(t20, 9).maxWickets).toBe(8);
    expect(toInningsRules({ ...t20, lastManStands: true }, 9).maxWickets).toBe(9);
  });
});
