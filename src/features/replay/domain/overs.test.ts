import { describe, expect, it } from 'vitest';
import { ballMark } from '@/shared/ui/cricket/ball-mark';
import { matchFile } from '../testing/match';
import { oversUpTo } from './overs';
import { createReplay, type ReplayInnings } from './replay';
import { ball, out } from '@/domain/testing/builders';

const [first, second] = createReplay(matchFile()).innings as [ReplayInnings, ReplayInnings];

describe('oversUpTo', () => {
  it('shows an empty over before the first ball', () => {
    expect(oversUpTo(first, 0)).toEqual([
      { index: 0, bowlers: [], balls: [], runs: 0, wickets: 0, ballsToCome: 3 },
    ]);
  });

  it('adds up the runs and leaves room for the balls to come', () => {
    const overs = oversUpTo(first, 3);
    expect(overs).toHaveLength(1);
    expect(overs[0]).toMatchObject({ index: 0, bowlers: ['Ezra'], runs: 5, ballsToCome: 1 });
    expect(overs[0]?.balls.map(({ step, label }) => [step, label])).toEqual([
      [1, '0.1'],
      [2, '0.2'],
      [3, '0.3'],
    ]);
  });

  it('starts a new over with its first ball, not before', () => {
    expect(oversUpTo(first, 4)).toHaveLength(1);
    expect(oversUpTo(first, 5).map(({ index }) => index)).toEqual([0, 1]);
  });

  it('counts wickets and expects no more balls once the innings is over', () => {
    const overs = oversUpTo(second, 5);
    expect(overs[0]).toMatchObject({ wickets: 1, runs: 5, ballsToCome: 0 });
    expect(overs[1]).toMatchObject({ runs: 8, ballsToCome: 0 });
    expect(overs[1]?.balls[0]?.step).toBe(12);
  });
});

describe('ballMark', () => {
  it.each([
    ['dot', '•', ball()],
    ['runs', '3', ball({ batterRuns: 3 })],
    ['four', '4', ball({ batterRuns: 4 })],
    ['runs', '4', ball({ batterRuns: 4, nonBoundary: true })],
    ['six', '6', ball({ batterRuns: 6 })],
    ['wicket', 'W', ball({ ...out('bowled') })],
    ['wicket', 'W', ball({ extras: { wides: 1 }, ...out('stumped') })],
    ['dot', '•', ball({ ...out('retired hurt') })],
    ['extra', 'wd', ball({ extras: { wides: 1 } })],
    ['extra', '5wd', ball({ extras: { wides: 5 } })],
    ['extra', 'nb', ball({ extras: { noBalls: 1 } })],
    ['extra', '5nb', ball({ batterRuns: 4, extras: { noBalls: 1 } })],
    ['extra', '3nb', ball({ extras: { noBalls: 1, byes: 2 } })],
    ['extra', 'b', ball({ extras: { byes: 1 } })],
    ['extra', '4lb', ball({ extras: { legByes: 4 } })],
    ['extra', '5p', ball({ extras: { penalty: 5 } })],
  ])('%s %s', (kind, label, delivery) => {
    expect(ballMark(delivery)).toEqual({ kind, label });
  });
});
