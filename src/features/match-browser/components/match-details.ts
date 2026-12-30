import { useLocale, useTranslations } from 'next-intl';
import { formatDate } from '@/shared/lib/format-date';
import type { MatchSummary } from '@/shared/match-data/index-schema';

/** Both teams in batting order. A team that never batted has no score. */
function orderTeams({ teams, scores, outcome }: MatchSummary) {
  const first = scores[0]?.team ?? 0;
  return ([first, first === 0 ? 1 : 0] as const).map((team, index) => ({
    name: teams[team],
    side: index === 0 ? ('a' as const) : ('b' as const),
    score: scores.find((score) => score.team === team),
    hasLost: outcome.winner !== undefined && outcome.winner !== team,
  }));
}

function useOutcome({ outcome, teams }: MatchSummary) {
  const t = useTranslations('matches.outcome');
  const { type, winner, by, margin = 0, tiebreak, method } = outcome;
  if (type === 'no-result') return t('noResult');

  const team = winner === undefined ? '' : teams[winner];
  if (type === 'tie') return tiebreak ? t(tiebreak, { team }) : t('tie');
  if (!by) return t('awarded', { team });
  const result = t(by, { team, margin });
  return method ? t('rainRule', { result }) : result;
}

/** Everything a card or row says about a match, in the visitor's language. */
export function useMatchDetails(match: MatchSummary) {
  const t = useTranslations('matches');
  const locale = useLocale();
  const teams = orderTeams(match);
  const outcome = useOutcome(match);
  const date = formatDate(match.date, locale);
  const [first, second] = teams.map(({ name }) => name);
  const title = t('detail.title', { first: first ?? '', second: second ?? '' });

  return {
    teams,
    outcome,
    date,
    title,
    href: `/match/${match.id}`,
  };
}
