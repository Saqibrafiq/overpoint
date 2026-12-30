'use client';

import { Archive, ArchiveRestore } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { notify } from '@/shared/ui/feedback/notify';
import { useClubAction } from '../hooks/use-club-action';
import { useClub } from './club-context';

interface ArchiveButtonProps {
  table: 'teams' | 'players';
  row: { id: string; archivedAt: string | null };
  onDone: () => void;
}

export function ArchiveButton({ table, row, onDone }: ArchiveButtonProps) {
  const t = useTranslations('club.archive');
  const { club, actions } = useClub();
  const { save, isPending, errorMessage } = useClubAction();
  const isArchived = row.archivedAt !== null;

  return (
    <div className="flex flex-col gap-2 border-t pt-4">
      <Button
        variant="secondary"
        disabled={isPending}
        onClick={() => {
          save(
            () => actions.archive(club.id, { table, id: row.id }, !isArchived),
            () => {
              notify.success(t(isArchived ? 'restored' : 'archived'));
              onDone();
            },
          );
        }}
      >
        {isArchived ? <ArchiveRestore aria-hidden /> : <Archive aria-hidden />}
        {t(isArchived ? 'restore' : 'archive')}
      </Button>
      <p className="text-xs text-fg-muted">{t('hint')}</p>
      <FieldError id="archive-error" message={errorMessage} />
    </div>
  );
}
