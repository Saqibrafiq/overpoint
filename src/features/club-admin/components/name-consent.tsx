'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { displayName } from '@/domain/squad/names';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { Switch } from '@/shared/ui/switch';
import { useClubAction } from '../hooks/use-club-action';
import type { Player } from '../server/read-club';
import { useClub } from './club-context';

interface NameConsentProps {
  player: Player;
  /** Players decide for themselves, admins record what the player said. */
  isOwn: boolean;
}

/** Whether the public may see the player's full name (FR-CL-04, FR-CL-05). */
export function NameConsent({ player, isOwn }: NameConsentProps) {
  const t = useTranslations('club.consent');
  const id = useId();
  const { actions } = useClub();
  const { save, isPending, errorMessage } = useClubAction();
  const name = displayName(
    { ...player, name: player.displayName, publicNameConsent: false, placeholder: player.initials },
    { isMember: false },
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor={id} className="text-sm font-medium">
            {t(isOwn ? 'ownLabel' : 'label')}
          </label>
          <p id={`${id}-hint`} className="text-sm text-fg-muted">
            {t(isOwn ? 'ownHint' : 'hint', { name })}
          </p>
        </div>
        <Switch
          id={id}
          aria-describedby={`${id}-hint`}
          checked={player.publicNameConsent}
          disabled={isPending}
          onCheckedChange={(consent) => {
            save(() => actions.saveNameConsent(player.id, consent));
          }}
        />
      </div>
      <FieldError id={`${id}-error`} message={errorMessage} />
    </div>
  );
}
