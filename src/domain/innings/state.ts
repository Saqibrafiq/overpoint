import type { Dismissal } from '../delivery/delivery';

export interface InningsRules {
  ballsPerOver: number;
  maxOvers: number;
  /** Ten in a normal innings, two in a super over. */
  maxWickets: number;
  /** Legal balls in overs the umpires miscounted, by over index (the first over is 0). */
  miscountedOvers?: Readonly<Record<number, number>>;
}

export interface BatterCard {
  player: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  /** Why the batter left. Missing while not out. Someone who retired hurt can return. */
  dismissal?: Dismissal & { bowler: string };
}

export interface BowlerCard {
  player: string;
  legalBalls: number;
  maidens: number;
  runs: number;
  wickets: number;
  wides: number;
  noBalls: number;
}

export interface Partnership {
  batters: readonly [string, string];
  runs: number;
  balls: number;
}

interface FallOfWicket {
  player: string;
  runs: number;
  over: number;
  ball: number;
}

export interface CurrentOver {
  legalBalls: number;
  conceded: number;
  /** Everyone who bowled in this over: more than one after an injury. */
  bowlers: readonly string[];
}

/** Who is expected to face next. A place is empty until a new batter comes in. */
export interface Ends {
  striker: string | null;
  nonStriker: string | null;
}

export type InningsEnd = 'all-out' | 'overs' | 'target' | 'ended-early';

export interface InningsState {
  rules: InningsRules;
  /** Runs needed to win, in a chase. */
  target: number | null;
  runs: number;
  wickets: number;
  completedOvers: number;
  currentOver: CurrentOver;
  ends: Ends;
  batters: readonly BatterCard[];
  bowlers: readonly BowlerCard[];
  /** The last one is the current partnership. */
  partnerships: readonly Partnership[];
  fallOfWickets: readonly FallOfWicket[];
  /** Null while the innings is in progress. */
  end: InningsEnd | null;
}
