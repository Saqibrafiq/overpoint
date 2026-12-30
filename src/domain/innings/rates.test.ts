import { describe, expect, it } from 'vitest';
import { ball, collapse, innings, play, repeat } from '../testing/builders';
import { ballsLeft, requiredRate, runRate, runsNeeded, wicketsInHand } from './rates';

describe('rates', () => {
  it('describes a chase', () => {
    const state = play(innings({ maxOvers: 2 }, 20), ...repeat(8, ball({ batterRuns: 2 })));

    expect(ballsLeft(state)).toBe(4);
    expect(runsNeeded(state)).toBe(4);
    expect(requiredRate(state)).toBe(6);
    expect(runRate(state)).toBe(12);
    expect(wicketsInHand(play(innings(), ...collapse(3)))).toBe(7);
  });

  it('has no run rate before the first ball, and nothing to chase without a target', () => {
    expect(runRate(innings())).toBe(0);
    expect(runsNeeded(innings())).toBeNull();
    expect(requiredRate(innings())).toBeNull();
  });

  it('needs nothing more once the target is reached, and has no rate once the balls run out', () => {
    const won = play(innings({ maxOvers: 1 }, 2), ...repeat(5, ball()), ball({ batterRuns: 6 }));
    expect(runsNeeded(won)).toBe(0);
    expect(requiredRate(won)).toBe(0);

    const lost = play(innings({ maxOvers: 1 }, 2), ...repeat(6, ball()));
    expect(requiredRate(lost)).toBeNull();
  });

  it('never has fewer than zero balls left in an over that ran long', () => {
    const state = innings({ maxOvers: 1, miscountedOvers: { 0: 8 } });

    expect(ballsLeft(play(state, ...repeat(7, ball())))).toBe(0);
  });
});
