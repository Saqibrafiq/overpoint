'use client';

import { useTranslations } from 'next-intl';
import { displayName } from '@/domain/squad/names';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { SwitchRow } from '@/shared/ui/setting-row';
import { useSave } from '@/shared/lib/use-save';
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
  const { actions } = useClub();
  const { save, isPending, errorMessage } = useSave();
  const name = displayName(
    { ...player, name: player.displayName, publicNameConsent: false, placeholder: player.initials },
    { isMember: false },
  );

  return (
    <div className="flex flex-col gap-2">
      <SwitchRow
        label={t(isOwn ? 'ownLabel' : 'label')}
        hint={t(isOwn ? 'ownHint' : 'hint', { name })}
        checked={player.publicNameConsent}
        disabled={isPending}
        onCheckedChange={(consent) => {
          save(() => actions.saveNameConsent(player.id, consent));
        }}
      />
      <FieldError id={`consent-error-${isOwn ? 'own' : player.id}`} message={errorMessage} />
    </div>
  );
}
