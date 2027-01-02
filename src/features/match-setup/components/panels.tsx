import { randomUUID } from 'node:crypto';
import { CalendarX2, Shield } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { requireSignIn } from '@/features/auth';
import { Link } from '@/shared/i18n/navigation';
import { toAppError } from '@/shared/lib/errors';
import { idSchema, type Role } from '@/shared/lib/schemas';
import { clubClient } from '@/shared/lib/supabase/club-access';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/feedback/empty-state';
import { copyDraft, emptyDraft, toDraft } from '../domain/draft';
import { saveMatch, saveToss } from '../server/actions';
import { readMatch, readMatches } from '../server/read-matches';
import { readClubForMatches } from '../server/read-setup';
import { MatchesList } from './matches-list';
import { SetupSteps } from './setup-steps';

const actions = { saveMatch, saveToss };

/** Everything the pages need. Outsiders get the same answer as for a wrong address. */
async function open(clubId: string, page: string, weakestRole: Role) {
  if (!idSchema.safeParse(clubId).success) notFound();
  await requireSignIn(`/club/${clubId}/matches${page}`);
  try {
    const client = await clubClient(clubId, weakestRole);
    const [club, matches] = await Promise.all([readClubForMatches(client), readMatches(client)]);
    return { client, club, matches };
  } catch (error) {
    if (toAppError(error).kind === 'forbidden') notFound();
    throw error;
  }
}

export async function MatchesPanel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { client, club, matches } = await open(id, '', 'member');
  return <MatchesList club={club} matches={matches} canEdit={client.role !== 'member'} />;
}

/*
 * The setup pages get a new key whenever the server renders them. The router keeps the state of
 * pages that people leave, and an old draft must not overwrite what someone else has saved since.
 */

interface NewMatchPanelProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function NewMatchPanel({ params, searchParams }: NewMatchPanelProps) {
  const [{ id }, { copy }] = await Promise.all([params, searchParams]);
  const { client, club, matches } = await open(id, '/new', 'scorer');
  const inUse = {
    teams: club.teams.filter(({ archivedAt }) => archivedAt === null),
    players: club.players.filter(({ archivedAt }) => archivedAt === null),
  };
  const [team] = inUse.teams;
  if (!team) return <NoTeams clubId={club.id} />;

  const copyId = idSchema.safeParse(copy).data;
  const original = copyId ? await readMatch(client, copyId) : null;
  return (
    <SetupSteps
      key={randomUUID()}
      club={club}
      matchId={null}
      matches={matches}
      actions={actions}
      initialDraft={
        original ? copyDraft(original, inUse) : emptyDraft(team.id, club.defaultVisibility)
      }
      toss={null}
    />
  );
}

export async function MatchPanel({ params }: { params: Promise<{ id: string; match: string }> }) {
  const { id, match: matchId } = await params;
  if (!idSchema.safeParse(matchId).success) notFound();
  const { client, club, matches } = await open(id, `/${matchId}`, 'scorer');
  const match = await readMatch(client, matchId);
  if (!match) notFound();
  if (match.hasStarted)
    return <HasStarted scorePage={`/club/${club.id}/matches/${match.id}/score`} />;
  return (
    <SetupSteps
      key={randomUUID()}
      club={club}
      matchId={match.id}
      matches={matches}
      actions={actions}
      initialDraft={toDraft(match)}
      toss={match.toss}
    />
  );
}

async function NoTeams({ clubId }: { clubId: string }) {
  const t = await getTranslations('matchSetup.noTeams');
  return (
    <Card>
      <EmptyState
        headingLevel="h1"
        icon={<Shield aria-hidden />}
        title={t('title')}
        description={t('description')}
        action={
          <Button asChild>
            <Link href={`/club/${clubId}?tab=teams`}>{t('action')}</Link>
          </Button>
        }
      />
    </Card>
  );
}

async function HasStarted({ scorePage }: { scorePage: string }) {
  const t = await getTranslations('matchSetup.started');
  return (
    <Card>
      <EmptyState
        headingLevel="h1"
        icon={<CalendarX2 aria-hidden />}
        title={t('title')}
        description={t('description')}
        action={
          <Button asChild>
            <Link href={scorePage}>{t('action')}</Link>
          </Button>
        }
      />
    </Card>
  );
}
