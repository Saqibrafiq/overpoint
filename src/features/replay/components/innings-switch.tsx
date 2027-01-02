'use client';

import { useTranslations } from 'next-intl';
import { teamCode } from '@/shared/lib/team-code';
import { Segmented } from '@/shared/ui/segmented';
import type { useViewedInnings } from '../hooks/use-viewed-innings';
import { useInningsName } from './innings-name';

type InningsSwitchProps = ReturnType<typeof useViewedInnings>;

/** Chooses between the innings played so far. Hidden while there is only one. */
export function InningsSwitch({ options, viewed, view }: InningsSwitchProps) {
  const t = useTranslations('replay.innings');
  const inningsName = useInningsName();
  if (options.length < 2) return null;

  return (
    <div className="max-w-full overflow-x-auto">
      <Segmented
        label={t('choose')}
        value={String(viewed.innings.index)}
        options={options.map((innings) => ({
          value: String(innings.index),
          label: t('option', {
            innings: inningsName(innings, true),
            team: teamCode(innings.team),
          }),
        }))}
        onValueChange={(value) => {
          view(Number(value));
        }}
        className="whitespace-nowrap"
      />
    </div>
  );
}
