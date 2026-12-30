'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ListFilter, MapPin, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { ChoiceCard } from '@/shared/ui/choice-card';
import { SelectField } from '@/shared/ui/select-field';
import { SuggestField, TextField } from '@/shared/ui/text-field';
import { suggestionsFrom } from '../domain/overview';
import { detailsSchema } from '../schemas';
import { CopyMatch } from './copy-match';
import { type StepProps, useSetup } from './setup-context';
import { ChoiceGroup, StepForm, StepSection } from './step-form';

/** Who plays, when and where, and who may watch (FR-MS-01). */
export function DetailsStep({ draft, save, ...status }: StepProps) {
  const t = useTranslations('matchSetup');
  const { club, matchId, matches } = useSetup();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(detailsSchema),
    mode: 'onBlur',
    defaultValues: draft.details,
  });
  const { errors } = formState;
  // An archived team stays with the matches it already has.
  const teams = club.teams.filter(
    ({ id, archivedAt }) => archivedAt === null || id === draft.details.teamId,
  );

  return (
    <StepForm
      step="details"
      submitLabel={t('steps.next.rules')}
      onSubmit={() => {
        void handleSubmit((details) => {
          save('rules', { details });
        })();
      }}
      {...status}
    >
      {!matchId && matches.length > 0 && <CopyMatch />}
      <StepSection title={t('details.teams')}>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-3">
          <SelectField
            label={t('details.team')}
            options={teams.map(({ id, name }) => ({ value: id, label: name }))}
            {...register('teamId')}
          />
          <SuggestField
            label={t('details.opponent')}
            icon={<Search aria-hidden />}
            suggestions={suggestionsFrom(matches.map(({ opponentName }) => opponentName))}
            error={errors.opponentName && t('details.invalid.opponent')}
            {...register('opponentName')}
          />
        </div>
      </StepSection>
      <StepSection title={t('details.whenAndWhere')}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <TextField
            label={t('details.date')}
            type="date"
            error={errors.date && t('details.invalid.date')}
            {...register('date')}
          />
          <TextField
            label={t('details.time')}
            type="time"
            error={errors.time && t('details.invalid.time')}
            {...register('time')}
          />
          <div className="col-span-2 lg:col-span-1">
            <SuggestField
              label={t('details.ground')}
              icon={<MapPin aria-hidden />}
              suggestions={suggestionsFrom([
                ...club.grounds,
                ...matches.map(({ ground }) => ground),
              ])}
              error={errors.ground && t('details.invalid.tooLong')}
              {...register('ground')}
            />
          </div>
          <div className="col-span-2 lg:col-span-1">
            <SuggestField
              label={t('details.competition')}
              icon={<ListFilter aria-hidden />}
              suggestions={suggestionsFrom(matches.map(({ competition }) => competition))}
              error={errors.competition && t('details.invalid.tooLong')}
              {...register('competition')}
            />
          </div>
        </div>
      </StepSection>
      <ChoiceGroup title={t('details.visibility')}>
        <div className="grid gap-3 lg:grid-cols-2">
          {(['public', 'members'] as const).map((visibility) => (
            <ChoiceCard
              key={visibility}
              type="radio"
              value={visibility}
              title={t(`details.visibilities.${visibility}.title`)}
              description={t(`details.visibilities.${visibility}.hint`)}
              {...register('visibility')}
            />
          ))}
        </div>
      </ChoiceGroup>
    </StepForm>
  );
}
