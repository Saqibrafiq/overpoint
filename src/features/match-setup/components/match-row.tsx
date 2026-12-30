import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { Link } from '@/shared/i18n/navigation';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { TeamMonogram } from '@/shared/ui/cricket/team-monogram';
import { hasAllPlayers, venueOf } from '../domain/overview';
import type { MatchSummary } from '../server/read-matches';
import type { SetupClub } from '../server/read-setup';
import { MatchTime, useFormatName } from './match-text';

function StatusBadge({ match }: { match: MatchSummary }) {
  const t = useTranslations('matchSetup.list.status');
  if (match.status === 'live') return <Badge tone="accent">{t('live')}</Badge>;
  if (match.status !== 'scheduled') return <Badge>{t(match.status)}</Badge>;
  return hasAllPlayers(match) ? (
    <Badge tone="success">{t('ready')}</Badge>
  ) : (
    <Badge tone="team-b">{t('playersMissing')}</Badge>
  );
}

interface TeamProps {
  name: string;
  side: 'a' | 'b';
  /** Which of the club's teams, if it has several. */
  detail?: string | undefined;
}

function Team({ name, side, detail }: TeamProps) {
  return (
    <li className="flex min-w-0 items-center gap-3">
      <TeamMonogram team={name} side={side} />
      <span className="min-w-0 font-medium break-words">
        {name}
        {detail && <span className="font-normal text-fg-muted"> · {detail}</span>}
      </span>
    </li>
  );
}

function Venue({ ground, venue }: { ground: string | null; venue: 'home' | 'away' | null }) {
  const t = useTranslations('matchSetup.list.venue');
  if (!ground) return null;
  return (
    <p className="max-w-full text-sm break-words text-fg-muted lg:text-right">
      {venue && `${t(venue)} · `}
      {ground}
    </p>
  );
}

export interface MatchRowProps {
  match: MatchSummary;
  club: Pick<SetupClub, 'id' | 'name' | 'grounds' | 'teams'>;
  /** Scorers and admins set matches up, members look. */
  canEdit: boolean;
}

export function MatchRow({ match, club, canEdit }: MatchRowProps) {
  const t = useTranslations('matchSetup.list');
  const formatName = useFormatName();
  const venue = venueOf(match.ground, club.grounds);
  const team = club.teams.find(({ id }) => id === match.teamId);
  const opponent = <Team name={match.opponentName} side="b" />;
  const action = t(hasAllPlayers(match) ? 'open' : 'finish');
  const isEditable = canEdit && match.status === 'scheduled';

  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-md border bg-surface p-4 lg:grid lg:grid-cols-4 lg:items-center lg:gap-6 lg:p-5',
        match.status === 'live' && 'border-fg-accent',
      )}
    >
      <div className="flex flex-col items-start gap-2">
        <StatusBadge match={match} />
        <p className="text-sm text-fg-muted">
          <MatchTime startsAt={match.startsAt} /> · {formatName(match.oversPerInnings)}
        </p>
      </div>
      <ul className="flex flex-col gap-2 lg:col-span-2">
        {venue === 'away' && opponent}
        <Team name={club.name} side="a" detail={club.teams.length > 1 ? team?.name : undefined} />
        {venue !== 'away' && opponent}
      </ul>
      <div className="flex min-w-0 flex-col gap-2 lg:items-end">
        <Venue ground={match.ground} venue={venue} />
        {isEditable && (
          <Button variant="secondary" asChild>
            <Link
              href={`/club/${club.id}/matches/${match.id}`}
              aria-label={t('openOne', { action, opponent: match.opponentName })}
            >
              {action}
            </Link>
          </Button>
        )}
      </div>
    </li>
  );
}
