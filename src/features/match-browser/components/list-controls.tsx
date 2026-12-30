'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/feedback/empty-state';
import { Segmented } from '@/shared/ui/segmented';
import { sortOrders } from '../domain/query';
import { useBrowse } from './browse-context';

export function SortControl() {
  const t = useTranslations('matches.sort');
  const { query, change } = useBrowse();
  return (
    <Segmented
      label={t('label')}
      value={query.sort}
      options={sortOrders.map((value) => ({ value, label: t(value) }))}
      onValueChange={(sort) => {
        change({ sort });
      }}
    />
  );
}

/** Dims the list while a new one is on its way. */
export function PendingList({ children }: { children: ReactNode }) {
  const { isPending } = useBrowse();
  return (
    <div
      aria-busy={isPending}
      className={cn('flex flex-col gap-3 transition-opacity', isPending && 'opacity-50')}
    >
      {children}
    </div>
  );
}

export function LoadMore() {
  const t = useTranslations('matches');
  const { isPending, showMore } = useBrowse();
  return (
    <Button
      variant="secondary"
      size="lg"
      className="mt-3 self-center"
      aria-disabled={isPending}
      onClick={() => {
        if (!isPending) showMore();
      }}
    >
      {t('more')}
    </Button>
  );
}

/** Nothing fits: offers a corrected spelling if there is one. */
export function NoMatches({ suggestion }: { suggestion: string | null }) {
  const t = useTranslations('matches');
  const { query, change, clear } = useBrowse();
  const { q } = query;
  const hint = suggestion ? ` ${t('empty.didYouMean', { suggestion })}` : '';

  return (
    <div className="rounded-lg border bg-surface">
      <EmptyState
        title={q ? t('empty.titleSearch', { query: q }) : t('empty.title')}
        description={q ? `${t('empty.descriptionSearch')}${hint}` : t('empty.description')}
        action={
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {suggestion && (
              <Button
                onClick={() => {
                  change({ q: suggestion });
                }}
              >
                <Search aria-hidden />
                {t('empty.search', { suggestion })}
              </Button>
            )}
            <Button variant={suggestion ? 'ghost' : 'secondary'} onClick={clear}>
              {t('filters.clear')}
            </Button>
          </div>
        }
      />
    </div>
  );
}
