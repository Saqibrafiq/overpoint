import { describe, expect, it } from 'vitest';
import type { InningsRules } from '../innings/state';
import { closeInnings } from '../innings/innings';
import { ball, collapse, innings, play, repeat } from '../testing/builders';
import { decideMatch, superOverRules, targetFor } from './match';

/** One-over innings in which each number is the runs scored off a ball. */
function contest(first: number[], second: number[], options: ContestOptions = {}) {
  const rules = { maxOvers: 1, ...options.rules };
  const score = (runs: number[]) => runs.map((batterRuns) => ball({ batterRuns }));
  const firstInnings = play(innings(rules), ...score(first));
  const target = targetFor(firstInnings, options.adjustedTarget);
  return {
    first: { team: 'foxes', innings: firstInnings },
    second: { team: 'hawks', innings: play(innings(rules, target), ...score(second)) },
  };
}

interface ContestOptions {
  rules?: Partial<InningsRules>;
  adjustedTarget?: number;
}

const tied = contest([1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1]);

describe('decideMatch', () => {
  it('is won by runs when the chase falls short', () => {
    expect(decideMatch(contest([4, 4, 0, 0, 0, 2], [1, 1, 1, 0, 0, 0]))).toEqual({
      type: 'win',
      winner: 'foxes',
      by: 'runs',
      margin: 7,
    });
  });

  it('is won by wickets when the target is reached', () => {
    const match = contest([1, 0, 0, 0, 0, 0], []);
    const chase = play(match.second.innings, ...collapse(3), ball({ batterRuns: 4 }));

    expect(decideMatch({ ...match, second: { team: 'hawks', innings: chase } })).toEqual({
      type: 'win',
      winner: 'hawks',
      by: 'wickets',
      margin: 7,
    });
  });

  it('measures the margin from a target that rain changed', () => {
    const match = contest([6, 6, 6, 6, 6, 6], [2, 2, 2, 2, 2, 0], { adjustedTarget: 21 });

    expect(decideMatch(match)).toMatchObject({ winner: 'foxes', by: 'runs', margin: 10 });
  });

  it('is lost by a team that injuries left without batters', () => {
    const match = contest([1, 1, 1, 1, 1, 1], [1, 1]);
    const chase = closeInnings(match.second.innings, 'all-out');

    expect(decideMatch({ ...match, second: { team: 'hawks', innings: chase } })).toMatchObject({
      winner: 'foxes',
      margin: 4,
    });
  });

  it('leaves unfinished matches undecided', () => {
    const match = contest([1, 1, 1, 1, 1, 1], [1, 1]);
    const rainedOff = closeInnings(match.second.innings, 'ended-early');
    expect(decideMatch(match)).toEqual({ type: 'undecided' });
    expect(decideMatch({ ...match, second: { team: 'hawks', innings: rainedOff } })).toEqual({
      type: 'undecided',
    });
    expect(decideMatch({ ...match, second: match.first })).toEqual({ type: 'undecided' });
  });
});

describe('ties and super overs', () => {
  const tiedSuperOver = contest(repeatRuns(1), repeatRuns(1), { rules: superOverRules });
  const wonSuperOver = contest(repeatRuns(1), [6, 6], { rules: superOverRules });

  function repeatRuns(runs: number) {
    return repeat(6, ball()).map(() => runs);
  }

  it('stays a tie without a super over, or when none of them is won', () => {
    expect(decideMatch(tied)).toEqual({ type: 'tie', superOverWinner: null });
    expect(decideMatch(tied, [tiedSuperOver])).toEqual({ type: 'tie', superOverWinner: null });
  });

  it('goes to the winner of the first super over that is not tied', () => {
    expect(decideMatch(tied, [tiedSuperOver, wonSuperOver])).toEqual({
      type: 'tie',
      superOverWinner: 'hawks',
    });
  });

  it('ends a super over after two wickets', () => {
    expect(play(innings(superOverRules), ...collapse(2)).end).toBe('all-out');
  });
});
