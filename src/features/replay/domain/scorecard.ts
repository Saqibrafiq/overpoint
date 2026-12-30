import type { BatterCard, BowlerCard, InningsState } from '@/domain/innings/state';

const text = (overs: number, balls: number) => `${String(overs)}.${String(balls)}`;

export function oversText({ completedOvers, currentOver }: InningsState) {
  return text(completedOvers, currentOver.legalBalls);
}

/** Runs per hundred balls. Null before the first ball. */
export function strikeRate({ runs, balls }: Pick<BatterCard, 'runs' | 'balls'>) {
  return balls === 0 ? null : (runs / balls) * 100;
}

/** Everyone who has batted so far, in batting order. */
export function battingRows({ batters, ends, end }: InningsState) {
  return batters.map((card) => ({
    ...card,
    strikeRate: strikeRate(card),
    atCrease: end === null && [ends.striker, ends.nonStriker].includes(card.player),
    onStrike: end === null && ends.striker === card.player,
  }));
}

function toBowlingRow(card: BowlerCard, ballsPerOver: number) {
  const { legalBalls, runs } = card;
  return {
    ...card,
    overs: text(Math.floor(legalBalls / ballsPerOver), legalBalls % ballsPerOver),
    economy: legalBalls === 0 ? null : (runs / legalBalls) * ballsPerOver,
  };
}

export function bowlingRows({ bowlers, rules }: InningsState) {
  return bowlers.map((card) => toBowlingRow(card, rules.ballsPerOver));
}

/** Runs that no batter scored. */
export function extrasIn({ runs, batters }: InningsState) {
  return runs - batters.reduce((sum, batter) => sum + batter.runs, 0);
}
