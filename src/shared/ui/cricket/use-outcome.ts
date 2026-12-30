import { useTranslations } from 'next-intl';
import type { MatchSummary } from '@/shared/match-data/index-schema';

/** The result of a match in one sentence, in the visitor's language. */
export function useOutcome({ outcome, teams }: Pick<MatchSummary, 'outcome' | 'teams'>) {
  const t = useTranslations('cricket.outcome');
  const { type, winner, by, margin = 0, tiebreak, method } = outcome;
  if (type === 'no-result') return t('noResult');

  const team = winner === undefined ? '' : teams[winner];
  if (type === 'tie') return tiebreak ? t(tiebreak, { team }) : t('tie');
  if (!by) return t('awarded', { team });
  const result = t(by, { team, margin });
  return method ? t('rainRule', { result }) : result;
}
