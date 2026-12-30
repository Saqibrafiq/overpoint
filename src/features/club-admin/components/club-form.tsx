'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { notify } from '@/shared/ui/feedback/notify';
import { SelectField } from '@/shared/ui/select-field';
import { TextAreaField, TextField } from '@/shared/ui/text-field';
import { useClubAction } from '../hooks/use-club-action';
import { clubFormSchema } from '../schemas';
import { useClub } from './club-context';
import { ListSection } from './list-section';
import { SaveForm } from './save-form';

export function ClubForm() {
  const t = useTranslations('club');
  const languages = useTranslations('common.languages');
  const { club, actions } = useClub();
  const { save, ...status } = useClubAction();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(clubFormSchema),
    mode: 'onBlur',
    defaultValues: {
      name: club.name,
      shortName: club.shortName,
      grounds: club.grounds.join('\n'),
      defaultLanguage: club.defaultLanguage,
      defaultVisibility: club.defaultVisibility,
    },
  });
  const { errors } = formState;

  const submit = handleSubmit((values) => {
    save(
      () => actions.saveClub(club.id, values),
      () => {
        notify.success(t('form.saved'));
      },
    );
  });

  return (
    <ListSection title={t('settings.title')}>
      <SaveForm onSubmit={submit} {...status}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t('settings.name')}
            error={errors.name && t('settings.invalid.name')}
            {...register('name')}
          />
          <TextField
            label={t('settings.shortName')}
            error={errors.shortName && t('settings.invalid.shortName')}
            {...register('shortName')}
          />
        </div>
        <TextAreaField
          label={t('settings.grounds')}
          rows={3}
          error={errors.grounds && t('settings.invalid.grounds')}
          {...register('grounds')}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label={t('settings.language')}
            options={[
              { value: 'en', label: languages('en') },
              { value: 'de', label: languages('de') },
            ]}
            {...register('defaultLanguage')}
          />
          <SelectField
            label={t('settings.visibility')}
            options={[
              { value: 'members', label: t('settings.visibilities.members') },
              { value: 'public', label: t('settings.visibilities.public') },
            ]}
            {...register('defaultVisibility')}
          />
        </div>
      </SaveForm>
    </ListSection>
  );
}
