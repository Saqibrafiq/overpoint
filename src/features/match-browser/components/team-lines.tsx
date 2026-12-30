import { useTranslations } from 'next-intl';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { TeamScore } from '@/shared/ui/cricket/team-score';
import { useMatchDetails } from './match-details';

/** Both teams with their scores, in batting order. */
export function TeamLines({ match, showOvers }: { match: MatchSummary; showOvers?: boolean }) {
  const t = useTranslations('matches');
  const { teams } = useMatchDetails(match);
  return (
    <span className="flex flex-col gap-2.5">
      {teams.map(({ name, side, score, hasLost }) => (
        <TeamScore
          key={side}
          team={name}
          side={side}
          score={score}
          noScore={t('didNotBat')}
          isDimmed={hasLost}
          {...(showOvers !== undefined && { showOvers })}
        />
      ))}
    </span>
  );
}
