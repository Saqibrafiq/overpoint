import { ballsLeft, requiredRate, runRate, runsNeeded, wicketsInHand } from '../innings/rates';
import type { InningsState } from '../innings/state';

/** The order is part of the model: training and the browser must use the same one. */
export const firstInningsFeatures = [
  'runs',
  'ballsLeft',
  'wicketsInHand',
  'runRate',
  'scheduledBalls',
] as const;

export const chaseFeatures = [
  'runsNeeded',
  'ballsLeft',
  'wicketsInHand',
  'target',
  'runRate',
  'requiredRate',
  'scheduledBalls',
] as const;

type FeatureName = (typeof firstInningsFeatures)[number] | (typeof chaseFeatures)[number];

export interface ModelInput {
  model: 'first-innings' | 'chase';
  values: readonly number[];
}

/** Turns the state of an innings into the numbers its win probability model expects. */
export function toModelInput(state: InningsState): ModelInput {
  const { rules, runs, target } = state;
  const shared = {
    runs,
    ballsLeft: ballsLeft(state),
    wicketsInHand: wicketsInHand(state),
    runRate: runRate(state),
    scheduledBalls: rules.maxOvers * rules.ballsPerOver,
  };
  if (target === null) {
    return { model: 'first-innings', values: firstInningsFeatures.map((name) => shared[name]) };
  }

  const needed = runsNeeded({ ...state, target });
  const all: Record<FeatureName, number> = {
    ...shared,
    target,
    runsNeeded: needed,
    // Without balls left the rate has no meaning; every needed run counts as a full over's worth.
    requiredRate: requiredRate(state) ?? needed * rules.ballsPerOver,
  };
  return { model: 'chase', values: chaseFeatures.map((name) => all[name]) };
}
