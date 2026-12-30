import type { InningsState } from '@/domain/innings/state';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import type { MatchFile } from '@/shared/match-data/schema';
import { compact } from './compact';

function formatOvers({ completedOvers, currentOver }: InningsState) {
  const balls = currentOver.legalBalls;
  return balls > 0 ? `${String(completedOvers)}.${String(balls)}` : String(completedOvers);
}

/** The entry of a match in the search index. Super overs only show in the outcome. */
export function summariseMatch(match: MatchFile, finals: readonly InningsState[]): MatchSummary {
  const { id, date, season, format, gender, competition, stage, venue, city, teams, outcome } =
    match;
  const scores = finals.flatMap((final, index) => {
    const innings = match.innings[index];
    if (!innings || innings.superOver) return [];
    const { runs, wickets } = final;
    return [{ team: innings.team, runs, wickets, overs: formatOvers(final) }];
  });
  const details = compact({ competition, stage, city });
  return { id, date, season, format, gender, ...details, venue, teams, outcome, scores };
}
