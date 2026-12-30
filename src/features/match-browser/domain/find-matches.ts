import { normaliseText } from '@/shared/lib/normalise-text';
import { teamCode } from '@/shared/lib/team-code';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import type { MatchQuery } from './query';

interface SearchableMatch {
  match: MatchSummary;
  /** Everything a search can find, normalised once. */
  text: string;
}

export function toSearchable(match: MatchSummary): SearchableMatch {
  const { teams, competition, stage, venue, city, season, date } = match;
  const parts = [...teams, ...teams.map(teamCode), competition, stage, venue, city, season, date];
  return { match, text: normaliseText(parts.filter(Boolean).join(' ')) };
}

type ResultKind = NonNullable<MatchQuery['result']>;

const closeRuns = { T20: 5, ODI: 10 };
const closeWickets = 2;
const bigChaseRuns = { T20: 200, ODI: 300 };

function isWinBy({ outcome }: MatchSummary, by: 'runs' | 'wickets') {
  return outcome.type === 'win' && outcome.by === by;
}

const isResult: Record<ResultKind, (match: MatchSummary) => boolean> = {
  runs: (match) => isWinBy(match, 'runs'),
  wickets: (match) => isWinBy(match, 'wickets'),
  tie: ({ outcome }) => outcome.type === 'tie',
  none: ({ outcome }) => outcome.type === 'no-result',
  close: (match) => {
    const { margin = Infinity } = match.outcome;
    if (isWinBy(match, 'runs')) return margin <= closeRuns[match.format];
    if (isWinBy(match, 'wickets')) return margin <= closeWickets;
    return match.outcome.type === 'tie';
  },
  chase: (match) =>
    isWinBy(match, 'wickets') && (match.scores[1]?.runs ?? 0) >= bigChaseRuns[match.format],
};

/** Counts a wicket in hand as about six runs, to compare both kinds of wins. */
const runsPerWicket = 6;

function finishMargin({ outcome }: MatchSummary) {
  if (outcome.type === 'tie') return 0;
  if (outcome.margin === undefined) return Infinity;
  return outcome.by === 'wickets' ? outcome.margin * runsPerWicket : outcome.margin;
}

function hasChosenDetails(match: MatchSummary, query: MatchQuery) {
  const details = ['format', 'competition', 'season', 'gender'] as const;
  return details.every((detail) => query[detail] === null || match[detail] === query[detail]);
}

/** Searches, filters and sorts. The given matches are sorted from new to old. */
export function findMatches(matches: readonly SearchableMatch[], query: MatchQuery) {
  const words = normaliseText(query.q ?? '')
    .split(/\s+/)
    .filter(Boolean);
  const found = matches.flatMap(({ match, text }) => {
    if (!hasChosenDetails(match, query)) return [];
    if (query.result && !isResult[query.result](match)) return [];
    return words.every((word) => text.includes(word)) ? [match] : [];
  });
  if (query.sort === 'newest') return found;

  const withMargin = found.map((match) => ({ match, margin: finishMargin(match) }));
  // Two infinite margins are equal, but their difference is not a number.
  withMargin.sort((a, b) => (a.margin === b.margin ? 0 : a.margin - b.margin));
  return withMargin.map(({ match }) => match);
}
