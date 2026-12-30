import { describe, expect, it } from 'vitest';
import { matchFile } from '../testing/match';
import { createReplay, locate } from './replay';
import { battingRows, bowlingRows, extrasIn, oversText, strikeRate } from './scorecard';

const replay = createReplay(matchFile());
const { state } = locate(replay, 11);

describe('battingRows', () => {
  it('marks who is at the crease and who is on strike', () => {
    const rows = battingRows(state);
    expect(rows.map(({ player, atCrease }) => [player, atCrease])).toEqual([
      ['Ezra', false],
      ['Finn', true],
      ['Gil', true],
    ]);
    expect(rows.filter(({ onStrike }) => onStrike)).toHaveLength(1);
    expect(rows[0]).toMatchObject({ runs: 4, balls: 2, fours: 1, strikeRate: 200 });
  });

  it('has nobody at the crease after the innings', () => {
    const rows = battingRows(locate(replay, 13).state);
    expect(rows.some(({ atCrease }) => atCrease)).toBe(false);
  });
});

describe('strikeRate', () => {
  it('needs at least one ball', () => {
    expect(strikeRate({ runs: 0, balls: 0 })).toBeNull();
    expect(strikeRate({ runs: 38, balls: 21 })).toBeCloseTo(180.95);
  });
});

describe('bowlingRows', () => {
  it('has overs and economy', () => {
    expect(bowlingRows(state)).toEqual([
      expect.objectContaining({ player: 'Asha', overs: '1.0', runs: 5, wickets: 1, economy: 5 }),
    ]);
  });

  it('has no economy before the first legal ball', () => {
    const wide = matchFile({
      innings: [{ team: 0, maxOvers: 1, balls: [[4, 5, 0, 0, { extras: { wides: 1 } }]] }],
    });
    const rows = bowlingRows(locate(createReplay(wide), 1).state);
    expect(rows[0]).toMatchObject({ overs: '0.0', economy: null });
  });
});

describe('totals', () => {
  it('counts what no batter scored as extras', () => {
    expect(extrasIn(locate(replay, 7).state)).toBe(1);
    expect(extrasIn(state)).toBe(0);
  });

  it('writes overs as overs and balls', () => {
    expect(oversText(locate(replay, 3).state)).toBe('0.2');
    expect(oversText(locate(replay, 7).state)).toBe('2.0');
  });
});
