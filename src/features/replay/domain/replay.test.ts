import { describe, expect, it } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { firstInnings, matchFile, superOverMatch, toEzra } from '../testing/match';
import { createReplay, latestOverEnd, locate, overStep, refAt, stepFromRef } from './replay';

const replay = createReplay(matchFile());

describe('createReplay', () => {
  it('has one step before every innings and one after every ball', () => {
    expect(replay.lastStep).toBe(13);
    expect(replay.innings.map(({ firstStep }) => firstStep)).toEqual([0, 8]);
  });

  it('gives the side that bats first the first colour, also when the other starts the super over', () => {
    const { innings } = createReplay(superOverMatch());
    expect(innings.map(({ side }) => side)).toEqual(['a', 'b', 'b', 'a']);
    expect(innings.map(({ team }) => team)).toEqual(['Lions', 'Tigers', 'Tigers', 'Lions']);
    expect(innings.map(({ superOver }) => superOver)).toEqual([0, 0, 1, 1]);
  });

  it('knows both teams even if only one batted', () => {
    const { teams } = createReplay(matchFile({ innings: [firstInnings] }));
    expect(teams).toEqual({ a: 'Lions', b: 'Tigers' });
  });

  it('refuses a file that breaks the rules of cricket', () => {
    const broken = matchFile({ innings: [{ team: 0, maxOvers: 1, balls: [toEzra(-1)] }] });
    expect(() => createReplay(broken)).toThrow(AppError);
  });
});

describe('locate', () => {
  it.each([
    [0, 0, 0],
    [7, 0, 7],
    [8, 1, 0],
    [13, 1, 5],
    [99, 1, 5],
    [-1, 0, 0],
  ])('step %i is innings %i after %i balls', (step, innings, balls) => {
    const position = locate(replay, step);
    expect(position.innings.index).toBe(innings);
    expect(position.balls).toBe(balls);
    expect(position.state).toBe(replay.innings[innings]?.states[balls]);
  });

  it('has the ball that led to the step, except at the start of an innings', () => {
    expect(locate(replay, 0).ball).toBeUndefined();
    expect(locate(replay, 1).ball?.delivery).toMatchObject({ batter: 'Asha', batterRuns: 4 });
  });
});

describe('ball labels', () => {
  it('count legal balls, so a wide shares its number with the next ball', () => {
    const labels = replay.innings[0]?.balls.map(({ label }) => label);
    expect(labels?.slice(0, 5)).toEqual(['0.1', '0.2', '0.3', '0.3', '1.1']);
  });
});

describe('ball references', () => {
  it.each([
    [1, '1-0.1'],
    [3, '1-0.3'],
    [4, '1-0.4'],
    [5, '1-1.1'],
    [8, '2-0.0'],
    [13, '2-1.2'],
  ])('step %i is %s and back', (step, ref) => {
    expect(refAt(replay, step)).toBe(ref);
    expect(stepFromRef(replay, ref)).toBe(step);
  });

  it('leaves the reference out at the start of the match', () => {
    expect(refAt(replay, 0)).toBeNull();
  });

  it.each([null, '', 'abc', '0-1.1', '3-0.1', '1-0.5', '1-9.1', '1-1.0'])(
    'starts at the beginning for %s',
    (ref) => {
      expect(stepFromRef(replay, ref)).toBe(0);
    },
  );
});

describe('latestOverEnd', () => {
  it.each([
    [3, null],
    [4, 4],
    [6, 4],
    [7, 7],
    [8, 7],
    [13, 13],
  ])('for step %i is %s', (step, expected) => {
    expect(latestOverEnd(replay, step)).toBe(expected);
  });
});

describe('overStep', () => {
  it('moves to the end of the over, then of the next one', () => {
    expect([1, 4, 7].map((step) => overStep(replay, step, 1))).toEqual([4, 7, 11]);
  });

  it('moves back to the start of the over, then of the one before', () => {
    expect([6, 4, 8, 9].map((step) => overStep(replay, step, -1))).toEqual([4, 0, 4, 8]);
  });

  it('stops at both ends of the match', () => {
    expect(overStep(replay, 13, 1)).toBe(13);
    expect(overStep(replay, 0, -1)).toBe(0);
  });
});
