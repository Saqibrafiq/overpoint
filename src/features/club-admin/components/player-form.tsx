'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { CheckboxField } from '@/shared/ui/checkbox-field';
import { notify } from '@/shared/ui/feedback/notify';
import { SelectField } from '@/shared/ui/select-field';
import { TextField } from '@/shared/ui/text-field';
import { useClubAction } from '../hooks/use-club-action';
import { playerFormSchema } from '../schemas';
import type { Player } from '../server/read-club';
import { useClub } from './club-context';
import { SaveForm } from './save-form';

const emptyValues = {
  displayName: '',
  shirtNumber: '',
  battingHand: '' as const,
  bowlingStyle: '',
  userId: '',
  adultConfirmed: false,
};

const toFormValues = (player: Player) => ({
  displayName: player.displayName,
  shirtNumber: player.shirtNumber?.toString() ?? '',
  battingHand: player.battingHand ?? ('' as const),
  bowlingStyle: player.bowlingStyle ?? '',
  userId: player.userId ?? '',
  // Confirmed when the player was added.
  adultConfirmed: true,
});

export function PlayerForm({ player, onDone }: { player?: Player; onDone: () => void }) {
  const t = useTranslations('club');
  const { club, members, actions } = useClub();
  const { save, ...status } = useClubAction();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(playerFormSchema),
    mode: 'onBlur',
    defaultValues: player ? toFormValues(player) : emptyValues,
  });
  const { errors } = formState;

  const submit = handleSubmit((values) => {
    save(
      () => actions.savePlayer(club.id, player?.id ?? null, values),
      () => {
        notify.success(t('form.saved'));
        onDone();
      },
    );
  });

  return (
    <SaveForm onSubmit={submit} {...status}>
      <TextField
        label={t('players.name')}
        autoComplete="off"
        error={errors.displayName && t('players.invalid.name')}
        {...register('displayName')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('players.shirtNumber')}
          inputMode="numeric"
          autoComplete="off"
          error={errors.shirtNumber && t('players.invalid.shirtNumber')}
          {...register('shirtNumber')}
        />
        <SelectField
          label={t('players.battingHand')}
          options={[
            { value: '', label: t('players.unknown') },
            { value: 'right', label: t('players.hands.right') },
            { value: 'left', label: t('players.hands.left') },
          ]}
          {...register('battingHand')}
        />
      </div>
      <TextField
        label={t('players.bowlingStyle')}
        placeholder={t('players.bowlingPlaceholder')}
        autoComplete="off"
        error={errors.bowlingStyle && t('players.invalid.bowlingStyle')}
        {...register('bowlingStyle')}
      />
      <SelectField
        label={t('players.member')}
        options={[
          { value: '', label: t('players.noMember') },
          ...members.map(({ userId, email }) => ({ value: userId, label: email })),
        ]}
        {...register('userId')}
      />
      {!player && (
        <CheckboxField
          label={t('players.adult')}
          error={errors.adultConfirmed && t('players.invalid.adult')}
          {...register('adultConfirmed')}
        />
      )}
    </SaveForm>
  );
}
