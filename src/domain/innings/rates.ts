import type { InningsState } from './state';

/** Scheduled legal balls still to come. */
export function ballsLeft({ rules, completedOvers, currentOver }: InningsState) {
  const oversLeft = rules.maxOvers - completedOvers;
  return Math.max(0, oversLeft * rules.ballsPerOver - currentOver.legalBalls);
}

export function wicketsInHand({ rules, wickets }: InningsState) {
  return rules.maxWickets - wickets;
}

/** Runs still needed to win, or null when there is no target. */
export function runsNeeded(state: InningsState & { target: number }): number;
export function runsNeeded(state: InningsState): number | null;
export function runsNeeded({ target, runs }: InningsState) {
  return target === null ? null : Math.max(0, target - runs);
}

function perOver(runs: number, balls: number, ballsPerOver: number) {
  return balls === 0 ? 0 : (runs / balls) * ballsPerOver;
}

export function runRate({ rules, runs, completedOvers, currentOver }: InningsState) {
  const bowled = completedOvers * rules.ballsPerOver + currentOver.legalBalls;
  return perOver(runs, bowled, rules.ballsPerOver);
}

/** Runs per over needed to win. Null without a target, or when no balls are left to get them. */
export function requiredRate(state: InningsState) {
  const needed = runsNeeded(state);
  const balls = ballsLeft(state);
  if (needed === null || (needed > 0 && balls === 0)) return null;
  return perOver(needed, balls, state.rules.ballsPerOver);
}
