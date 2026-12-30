import type { InningsState } from './state';

export type BowlingError = 'bowler-not-finished' | 'consecutive-overs' | 'bowler-limit-reached';

function checkLimits(state: InningsState, bowler: string): BowlingError | null {
  if (state.previousBowlers.includes(bowler)) return 'consecutive-overs';

  const { maxOversPerBowler, ballsPerOver } = state.rules;
  if (maxOversPerBowler == null) return null;
  const balls = state.bowlers.find(({ player }) => player === bowler)?.legalBalls ?? 0;
  // Part of an over counts as a whole one.
  return Math.ceil(balls / ballsPerOver) >= maxOversPerBowler ? 'bowler-limit-reached' : null;
}

/** Whether this bowler may bowl the next ball. */
export function checkBowler(state: InningsState, bowler: string): BowlingError | null {
  const current = state.currentOver.bowlers.at(-1);
  if (current === undefined) return checkLimits(state, bowler);
  return current === bowler ? null : 'bowler-not-finished';
}

/** Whether this bowler may finish an over that someone else had to leave. */
export function checkReliefBowler(state: InningsState, bowler: string): BowlingError | null {
  // Someone who already bowled in this over may come back to finish it.
  return state.currentOver.bowlers.includes(bowler) ? null : checkLimits(state, bowler);
}

/** Someone else finishes the over, usually after an injury. */
export function relieveBowler(state: InningsState, bowler: string): InningsState {
  const { currentOver } = state;
  // Every ball that is not legal costs a run, so without either nobody has bowled yet.
  const hasBegun = currentOver.legalBalls > 0 || currentOver.conceded > 0;
  const others = hasBegun ? currentOver.bowlers.filter((other) => other !== bowler) : [];
  return { ...state, currentOver: { ...currentOver, bowlers: [...others, bowler] } };
}
