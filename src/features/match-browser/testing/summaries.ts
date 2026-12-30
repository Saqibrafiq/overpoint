import type { MatchSummary } from '@/shared/match-data/index-schema';

/** India beat Pakistan by 5 runs in a men's T20 final, unless the details say otherwise. */
export function summary(details: Partial<MatchSummary> = {}): MatchSummary {
  return {
    id: '1',
    date: '2024-06-09',
    season: '2024',
    format: 'T20',
    gender: 'male',
    competition: 'World Cup',
    stage: 'Final',
    venue: 'Green Park, Kingston',
    city: 'Kingston',
    teams: ['Pakistan', 'India'],
    outcome: { type: 'win', winner: 1, by: 'runs', margin: 5 },
    scores: [
      { team: 1, runs: 119, wickets: 10, overs: '19' },
      { team: 0, runs: 114, wickets: 7, overs: '20' },
    ],
    ...details,
  };
}
