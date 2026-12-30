import { describe, expect, it } from 'vitest';
import { firstInnings, matchFile, secondInnings, superOverMatch } from '../testing/match';
import { createReplay } from './replay';
import { scoreboard } from './scoreboard';

const replay = createReplay(matchFile());

describe('scoreboard', () => {
  it('shows the first innings with its rates', () => {
    const board = scoreboard(replay, 2);
    expect(board.sides[0]).toMatchObject({ side: 'a', team: 'Lions', isBatting: true });
    expect(board.sides[0].score).toMatchObject({ runs: 4, wickets: 0, overs: '0.2', rate: 6 });
    expect(board.sides[1]).toMatchObject({ side: 'b', team: 'Tigers', isBatting: false });
    expect(board.sides[1].score).toBeNull();
    expect(board.situation).toEqual({ type: 'setting', rate: 6, ballsLeft: 4 });
    expect(board.partnership).toEqual({ runs: 4, balls: 2, wicket: 1 });
  });

  it('announces the target between the innings', () => {
    const board = scoreboard(replay, 7);
    expect(board.sides[0].score).toMatchObject({ runs: 12, overs: '2.0' });
    expect(board.sides[0].isBatting).toBe(false);
    expect(board.situation).toEqual({ type: 'break', target: 13, balls: 6 });
    expect(board.partnership).toBeNull();
  });

  it('shows what a chase still needs', () => {
    const board = scoreboard(replay, 11);
    expect(board.sides[0].score).toMatchObject({ runs: 12, overs: '2.0' });
    expect(board.sides[1]).toMatchObject({ isBatting: true });
    expect(board.situation).toEqual({ type: 'chase', needed: 8, ballsLeft: 3, rate: 8 });
    expect(board.partnership).toEqual({ runs: 1, balls: 1, wicket: 2 });
  });

  it('gives the result away only at the very end', () => {
    expect(scoreboard(replay, 12).situation.type).toBe('chase');
    expect(scoreboard(replay, 13).situation).toEqual({ type: 'result' });
    expect(scoreboard(replay, 13).sides[1].isBatting).toBe(false);
  });

  it('has a result after one innings if there was no second', () => {
    const single = createReplay(matchFile({ innings: [firstInnings] }));
    expect(scoreboard(single, 7).situation).toEqual({ type: 'result' });
  });

  it('shows only the rate of a chase whose target is not on record', () => {
    const { target, ...untargeted } = secondInnings;
    expect(target).toBe(13);
    const rained = createReplay(
      matchFile({ innings: [firstInnings, { ...untargeted, closed: 'ended-early' }] }),
    );
    expect(scoreboard(rained, 7).situation).toEqual({ type: 'break', target: null, balls: 6 });
    expect(scoreboard(rained, 9).situation).toMatchObject({ type: 'setting', ballsLeft: 5 });
  });

  it('starts again for a super over and keeps the teams in their places', () => {
    const superOver = createReplay(superOverMatch());
    const tied = scoreboard(superOver, 14);
    expect(tied.situation).toEqual({ type: 'tied' });
    expect(tied.superOver).toBe(0);

    const board = scoreboard(superOver, 16);
    expect(board.superOver).toBe(1);
    expect(board.sides[0]).toMatchObject({ team: 'Lions', score: null });
    expect(board.sides[1].score).toMatchObject({ runs: 6, wickets: 0 });
  });
});
