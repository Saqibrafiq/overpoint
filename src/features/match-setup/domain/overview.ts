import type { MatchSummary } from '../server/read-matches';

export const groups = ['live', 'upcoming', 'finished'] as const;
export type Group = (typeof groups)[number];

const groupOf = {
  live: 'live',
  scheduled: 'upcoming',
  completed: 'finished',
  abandoned: 'finished',
} as const satisfies Record<MatchSummary['status'], Group>;

/** The matches of a group. The next match comes first, and so does the latest finished one. */
export function matchesIn(group: Group, matches: readonly MatchSummary[]) {
  const direction = group === 'upcoming' ? 1 : -1;
  return matches
    .filter(({ status }) => groupOf[status] === group)
    .toSorted((a, b) => direction * (Date.parse(a.startsAt) - Date.parse(b.startsAt)));
}

export const hasAllPlayers = ({ homePlayers, playersPerSide }: MatchSummary) =>
  homePlayers >= playersPerSide;

/** Where the match is, seen from the club. Unknown without a ground, or without home grounds. */
export function venueOf(ground: string | null, homeGrounds: readonly string[]) {
  if (!ground || homeGrounds.length === 0) return null;
  const isHome = homeGrounds.some((home) => home.toLowerCase() === ground.toLowerCase());
  return isHome ? 'home' : 'away';
}

/** What was typed before, without repetitions and in alphabetical order. */
export const suggestionsFrom = (values: readonly (string | null)[]) =>
  [...new Set(values.filter((value) => value !== null))].toSorted((a, b) => a.localeCompare(b));
