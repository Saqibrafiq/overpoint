import type { BallData, InningsData, MatchFile } from '@/shared/match-data/schema';

/** Positions in `players`: the first team is 0 to 3, the second one 4 to 7. */
const players = ['Asha', 'Bela', 'Cara', 'Dina', 'Ezra', 'Finn', 'Gil', 'Hugo'];

type Details = NonNullable<BallData[4]>;

/** A ball from Ezra to Asha, with Bela at the other end. */
function toAsha(runs: number, details?: Details): BallData {
  return details ? [0, 1, 4, runs, details] : [0, 1, 4, runs];
}

/** A ball from Asha to Ezra, with Finn at the other end. */
export function toEzra(runs: number, details?: Details): BallData {
  return details ? [4, 5, 0, runs, details] : [4, 5, 0, runs];
}

/**
 * Two overs of three balls each. Lions make 12: a four, a dot, a wide and a one, then a six and
 * two dots. Tigers win with a six off the fifth ball, after losing Ezra.
 */
export const firstInnings: InningsData = {
  team: 1,
  maxOvers: 2,
  balls: [
    toAsha(4),
    toAsha(0),
    toAsha(0, { extras: { wides: 1 } }),
    toAsha(1),
    [0, 1, 5, 6],
    [0, 1, 5, 0],
    [0, 1, 5, 0],
  ],
};

export const secondInnings: InningsData = {
  team: 0,
  maxOvers: 2,
  target: 13,
  balls: [
    toEzra(4),
    toEzra(0, { dismissals: [{ kind: 'caught', out: 4, fielders: [2] }] }),
    [6, 5, 0, 1],
    [6, 5, 1, 2],
    [6, 5, 1, 6],
  ],
};

export function matchFile(changes: Partial<MatchFile> = {}): MatchFile {
  return {
    version: 1,
    id: '42',
    date: '2024-06-09',
    season: '2024',
    format: 'T20',
    gender: 'male',
    competition: 'Coastal League',
    stage: 'Final',
    venue: 'Harbour Oval',
    teams: ['Tigers', 'Lions'],
    toss: { winner: 0, decision: 'field' },
    players,
    ballsPerOver: 3,
    outcome: { type: 'win', winner: 0, by: 'wickets', margin: 9 },
    innings: [firstInnings, secondInnings],
    ...changes,
  };
}

/** The same match, but tied and decided by a super over in which Tigers bat first. */
export function superOverMatch(): MatchFile {
  return matchFile({
    outcome: { type: 'tie', winner: 0, tiebreak: 'super-over' },
    innings: [
      firstInnings,
      { ...secondInnings, balls: [...secondInnings.balls.slice(0, 4), [6, 5, 1, 5], [5, 6, 1, 0]] },
      { team: 0, superOver: true, maxOvers: 1, balls: [toEzra(6), toEzra(1), toEzra(1)] },
      {
        team: 1,
        superOver: true,
        maxOvers: 1,
        target: 9,
        balls: [toAsha(1), toAsha(0), toAsha(0)],
      },
    ],
  });
}
