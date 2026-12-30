import { useTranslations } from 'next-intl';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { Badge } from '@/shared/ui/badge';

/** The format, and whether women played: national teams share their names. */
export function MatchBadges({ match }: { match: MatchSummary }) {
  const t = useTranslations('matches');
  return (
    <span className="flex shrink-0 gap-1.5">
      {match.gender === 'female' && <Badge>{t('women')}</Badge>}
      <Badge>{match.format}</Badge>
    </span>
  );
}
