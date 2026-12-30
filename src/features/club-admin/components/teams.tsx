'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Shield } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/feedback/empty-state';
import { notify } from '@/shared/ui/feedback/notify';
import { TextField } from '@/shared/ui/text-field';
import { useClubAction } from '../hooks/use-club-action';
import { teamSchema } from '../schemas';
import type { Team } from '../server/read-club';
import { ArchiveButton } from './archive-button';
import { useClub } from './club-context';
import { EditButton, EditDialog } from './edit-dialog';
import { ArchivableList, ListSection, Row } from './list-section';
import { SaveForm } from './save-form';

function TeamForm({ team, onDone }: { team?: Team; onDone: () => void }) {
  const t = useTranslations('club');
  const { club, actions } = useClub();
  const { save, ...status } = useClubAction();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(teamSchema),
    mode: 'onBlur',
    defaultValues: { name: team?.name ?? '' },
  });

  const submit = handleSubmit((values) => {
    save(
      () => actions.saveTeam(club.id, team?.id ?? null, values),
      () => {
        notify.success(t('form.saved'));
        onDone();
      },
    );
  });

  return (
    <SaveForm onSubmit={submit} {...status}>
      <TextField
        label={t('teams.name')}
        placeholder={t('teams.placeholder')}
        autoComplete="off"
        error={formState.errors.name && t('teams.invalid')}
        {...register('name')}
      />
    </SaveForm>
  );
}

function AddTeam() {
  const t = useTranslations('club.teams');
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
      {(close) => <TeamForm onDone={close} />}
    </EditDialog>
  );
}

export function Teams() {
  const t = useTranslations('club.teams');
  const { club, isAdmin } = useClub();
  const teams = isAdmin ? club.teams : club.teams.filter((team) => team.archivedAt === null);

  return (
    <ListSection title={t('title')} action={isAdmin && <AddTeam />}>
      <ArchivableList
        items={teams}
        empty={
          <EmptyState
            icon={<Shield aria-hidden />}
            title={t('empty')}
            description={t(isAdmin ? 'emptyAdmin' : 'emptyMember')}
          />
        }
      >
        {(team) => (
          <Row key={team.id} title={team.name}>
            {isAdmin && (
              <EditDialog
                title={t('edit')}
                description={t('editHint')}
                trigger={<EditButton label={t('editOne', { name: team.name })} />}
              >
                {(close) => (
                  <>
                    <TeamForm team={team} onDone={close} />
                    <ArchiveButton table="teams" row={team} onDone={close} />
                  </>
                )}
              </EditDialog>
            )}
          </Row>
        )}
      </ArchivableList>
    </ListSection>
  );
}
