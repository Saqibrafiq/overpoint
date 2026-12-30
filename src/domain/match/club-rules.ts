import type { InningsRules } from '../innings/state';

export interface ClubRules {
  oversPerInnings: number;
  playersPerSide: number;
  /** Null when there is no limit. */
  maxOversPerBowler: number | null;
  wideRuns: 1 | 2;
  noBallRuns: 1 | 2;
  /** The ball after a no-ball is a free hit. */
  freeHit: boolean;
  /** False when a wide counts as one of the balls of the over. */
  rebowlWides: boolean;
  /** The last batter may continue alone. */
  lastManStands: boolean;
}

const standard = {
  playersPerSide: 11,
  wideRuns: 1,
  noBallRuns: 1,
  freeHit: true,
  rebowlWides: true,
  lastManStands: false,
} as const;

/** Starting points for match setup. Every value can be changed. */
export const clubRulePresets = {
  t20: { ...standard, oversPerInnings: 20, maxOversPerBowler: 4 },
  overs40: { ...standard, oversPerInnings: 40, maxOversPerBowler: 8 },
  overs50: { ...standard, oversPerInnings: 50, maxOversPerBowler: 10 },
} as const satisfies Record<string, ClubRules>;

/** The limits match setup offers. Rain can shorten a match further. */
const clubRuleLimits = {
  oversPerInnings: { min: 5, max: 50 },
  playersPerSide: { min: 6, max: 11 },
} as const;

const isWithin = (value: number, { min, max }: { min: number; max: number }) =>
  Number.isInteger(value) && value >= min && value <= max;

export function areValidRules(rules: ClubRules) {
  const { oversPerInnings, playersPerSide, maxOversPerBowler } = rules;
  return (
    isWithin(oversPerInnings, clubRuleLimits.oversPerInnings) &&
    isWithin(playersPerSide, clubRuleLimits.playersPerSide) &&
    (maxOversPerBowler === null || isWithin(maxOversPerBowler, { min: 1, max: oversPerInnings }))
  );
}

/** The rules of one innings, for a team that may have turned up short of players. */
export function toInningsRules(rules: ClubRules, batters: number): InningsRules {
  return {
    ballsPerOver: 6,
    maxOvers: rules.oversPerInnings,
    maxWickets: rules.lastManStands ? batters : batters - 1,
    maxOversPerBowler: rules.maxOversPerBowler,
    wideRuns: rules.wideRuns,
    noBallRuns: rules.noBallRuns,
    rebowlWides: rules.rebowlWides,
    freeHit: rules.freeHit,
    lastManStands: rules.lastManStands,
  };
}
