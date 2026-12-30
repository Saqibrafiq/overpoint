import type { z } from 'zod';
import type { sourceMatchSchema } from '../schemas';

type SourceInput = z.input<typeof sourceMatchSchema>;
type InningsInput = NonNullable<SourceInput['innings']>[number];
type DeliveryInput = NonNullable<InningsInput['overs']>[number]['deliveries'][number];
type OutcomeInput = SourceInput['info']['outcome'];

/** A ball between two batters who never get out, unless the details say otherwise. */
export function ball(batterRuns = 0, details: Partial<DeliveryInput> = {}): DeliveryInput {
  const extras = Object.values(details.extras ?? {}).reduce<number>(
    (sum, runs) => sum + (runs ?? 0),
    0,
  );
  return {
    batter: 'Ann',
    non_striker: 'Bea',
    bowler: 'Cat',
    runs: { batter: batterRuns, extras, total: batterRuns + extras },
    ...details,
  };
}

/** An innings that scores the given runs, ball by ball. */
export function innings(
  team: string,
  balls: readonly (number | DeliveryInput)[],
  details: Partial<InningsInput> = {},
): InningsInput {
  const deliveries = balls.map((item) => (typeof item === 'number' ? ball(item) : item));
  const overs = Array.from({ length: Math.ceil(deliveries.length / 6) }, (_, over) => ({
    over,
    deliveries: deliveries.slice(over * 6, over * 6 + 6),
  }));
  return { team, overs, ...details };
}

interface SourceOptions {
  outcome: OutcomeInput;
  innings: InningsInput[];
  overs?: number;
}

/** A Cricsheet file for a short match between Reds and Blues. Reds bat first. */
export function sourceMatch({ outcome, innings: played, overs = 2 }: SourceOptions): SourceInput {
  return {
    meta: { data_version: '1.3.0' },
    info: {
      balls_per_over: 6,
      overs,
      dates: ['2026-05-01'],
      event: { name: 'Friendly Cup' },
      gender: 'female',
      match_type: 'T20',
      outcome,
      players: { Reds: ['Ann', 'Bea'], Blues: ['Cat'] },
      season: 2026,
      teams: ['Reds', 'Blues'],
      toss: { winner: 'Reds', decision: 'bat' },
      venue: 'Green Park',
    },
    innings: played,
  };
}

export const over = (runs: number) => [runs, 0, 0, 0, 0, 0];
