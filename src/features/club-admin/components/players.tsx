'use client';

import { Eye, Plus, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/feedback/empty-state';
import type { Player } from '../server/read-club';
import { ArchiveButton } from './archive-button';
import { useClub } from './club-context';
import { EditButton, EditDialog } from './edit-dialog';
import { ArchivableList, ListSection, Row } from './list-section';
import { NameConsent } from './name-consent';
import { PlayerForm } from './player-form';

function AddPlayer() {
  const t = useTranslations('club.players');
  return (
    <EditDialog
      title={t('add')}
      description={t('addHint')}
      trigger={
        <Button variant="secondary">
          <Plus aria-hidden />
          {t('add')}
        </Button>
      }
    >
      {(close) => <PlayerForm onDone={close} />}
    </EditDialog>
  );
}

function EditPlayer({ player }: { player: Player }) {
  const t = useTranslations('club.players');
  return (
    <EditDialog
      title={player.displayName}
      description={t('editHint')}
      trigger={<EditButton label={t('editOne', { name: player.displayName })} />}
    >
      {(close) => (
        <>
          <PlayerForm player={player} onDone={close} />
          <div className="border-t pt-4">
            <NameConsent player={player} isOwn={false} />
          </div>
          <ArchiveButton table="players" row={player} onDone={close} />
        </>
      )}
    </EditDialog>
  );
}

function PlayerRow({ player }: { player: Player }) {
  const t = useTranslations('club.players');
  const { isAdmin } = useClub();
  const { shirtNumber, battingHand, bowlingStyle } = player;
  const details = [battingHand && t(`bats.${battingHand}`), bowlingStyle].filter(Boolean);

  return (
    <Row
      title={
        <>
          {player.displayName}
          {shirtNumber !== null && (
            <span className="ml-2 font-mono text-mono-sm text-fg-muted">
              <span className="sr-only">{t('shirtNumber')} </span>
              {shirtNumber}
            </span>
          )}
        </>
      }
      details={details.join(' · ')}
      badges={
        isAdmin &&
        player.publicNameConsent && (
          <Badge tone="success">
            <Eye aria-hidden />
            {t('isPublic')}
          </Badge>
        )
      }
    >
      {isAdmin && <EditPlayer player={player} />}
    </Row>
  );
}

export function Players() {
  const t = useTranslations('club.players');
  const { club, userId, isAdmin } = useClub();
  const me = club.players.find((player) => player.userId === userId);
  const players = isAdmin
    ? club.players
    : club.players.filter((player) => player.archivedAt === null);

  return (
    <div className="flex flex-col gap-4">
      {me && (
        <Card>
          <NameConsent player={me} isOwn />
        </Card>
      )}
      <ListSection title={t('title')} action={isAdmin && <AddPlayer />}>
        <ArchivableList
          items={players}
          empty={
            <EmptyState
              icon={<Users aria-hidden />}
              title={t('empty')}
              description={t(isAdmin ? 'emptyAdmin' : 'emptyMember')}
            />
          }
        >
          {(player) => <PlayerRow key={player.id} player={player} />}
        </ArchivableList>
      </ListSection>
    </div>
  );
}
