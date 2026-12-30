'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { formats, genders, results } from '../domain/query';
import { useCompetitions } from '../hooks/use-competitions';
import { useBrowse } from './browse-context';
import { FilterMenu } from './filter-menu';

const plain = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

function CompetitionFilter() {
  const t = useTranslations('matches.filters');
  const { query, change } = useBrowse();
  const { state, load } = useCompetitions();

  return (
    <FilterMenu
      name={t('names.competition')}
      value={query.competition}
      options={state.status === 'ready' ? plain(state.names) : []}
      onChange={(competition) => {
        change({ competition });
      }}
      onOpen={() => void load()}
      {...(state.status !== 'ready' && {
        status: t(state.status === 'failed' ? 'failed' : 'loading'),
      })}
    />
  );
}

/** Finds the typed value again after a menu, which only knows text. */
function pick<Value extends string>(values: readonly Value[], chosen: string | null) {
  return values.find((value) => value === chosen) ?? null;
}

export function FilterBar({ seasons }: { seasons: readonly string[] }) {
  const t = useTranslations('matches.filters');
  const { query, change, clear } = useBrowse();
  const { q, format, competition, season, gender, result } = query;
  const hasFilters = [q, format, competition, season, gender, result].some(Boolean);

  return (
    <div role="group" aria-label={t('label')} className="flex flex-wrap items-center gap-2">
      <FilterMenu
        name={t('names.format')}
        value={format}
        options={formats.map((value) => ({ value, label: t(`format.${value}`) }))}
        onChange={(value) => {
          change({ format: pick(formats, value) });
        }}
      />
      <CompetitionFilter />
      <FilterMenu
        name={t('names.season')}
        value={season}
        options={plain(seasons)}
        onChange={(value) => {
          change({ season: value });
        }}
      />
      <FilterMenu
        name={t('names.gender')}
        value={gender}
        options={genders.map((value) => ({ value, label: t(`gender.${value}`) }))}
        onChange={(value) => {
          change({ gender: pick(genders, value) });
        }}
      />
      <FilterMenu
        name={t('names.result')}
        value={result}
        options={results.map((value) => ({ value, label: t(`result.${value}`) }))}
        onChange={(value) => {
          change({ result: pick(results, value) });
        }}
      />
      {hasFilters && (
        <Button variant="ghost" onClick={clear}>
          {t('clear')}
        </Button>
      )}
    </div>
  );
}
