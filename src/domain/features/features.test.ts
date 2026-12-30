import { describe, expect, it } from 'vitest';
import { ball, collapse, innings, play, repeat } from '../testing/builders';
import { chaseFeatures, firstInningsFeatures, toModelInput } from './features';

const named = (names: readonly string[], values: readonly number[]) =>
  Object.fromEntries(names.map((name, index) => [name, values[index]]));

describe('toModelInput', () => {
  it('describes the first innings', () => {
    const state = play(innings(), ...collapse(2), ...repeat(4, ball({ batterRuns: 3 })));
    const { model, values } = toModelInput(state);

    expect(model).toBe('first-innings');
    expect(named(firstInningsFeatures, values)).toEqual({
      runs: 12,
      ballsLeft: 114,
      wicketsInHand: 8,
      runRate: 12,
      scheduledBalls: 120,
    });
  });

  it('describes a chase', () => {
    const { model, values } = toModelInput(
      play(innings({}, 178), ...repeat(6, ball({ batterRuns: 2 }))),
    );

    expect(model).toBe('chase');
    expect(named(chaseFeatures, values)).toEqual({
      runsNeeded: 166,
      ballsLeft: 114,
      wicketsInHand: 10,
      target: 178,
      runRate: 12,
      requiredRate: (166 / 114) * 6,
      scheduledBalls: 120,
    });
  });

  it('stays a finite number when no balls are left', () => {
    const { values } = toModelInput(play(innings({ maxOvers: 1 }, 5), ...repeat(6, ball())));

    expect(named(chaseFeatures, values)).toMatchObject({ requiredRate: 30, ballsLeft: 0 });
  });
});
