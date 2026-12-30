import { useTranslations } from 'next-intl';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { maxPages } from '../domain/query';
import { BrowseProvider } from './browse-context';
import { FilterBar } from './filter-bar';
import { LoadMore, NoMatches, PendingList, SortControl } from './list-controls';
import { ListSearch } from './list-search';
import { MatchRow } from './match-row';

interface MatchListProps {
  matches: readonly MatchSummary[];
  total: number;
  suggestion: string | null;
  seasons: readonly string[];
  /** How many pages are open. */
  pages: number;
}

/** The list with its heading, filters and order, for one state of the URL. */
export function MatchList({ matches, total, suggestion, seasons, pages }: MatchListProps) {
  const t = useTranslations('matches');
  const hasMore = matches.length < total;

  return (
    <BrowseProvider>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-overline text-fg-muted">{t('overline')}</p>
          <div className="flex flex-wrap items-baseline gap-x-4">
            <h2 className="text-h2">{t('title')}</h2>
            <p role="status" className="font-mono text-mono-sm text-fg-muted">
              {t('count', { count: total })}
            </p>
          </div>
        </div>
        <SortControl />
      </div>
      <ListSearch />
      <FilterBar seasons={seasons} />
      <PendingList>
        {matches.map((match) => (
          <MatchRow key={match.id} match={match} />
        ))}
        {total === 0 && <NoMatches suggestion={suggestion} />}
        {hasMore && pages < maxPages && <LoadMore />}
        {hasMore && pages >= maxPages && (
          <p className="pt-3 text-center text-sm text-fg-muted">{t('end')}</p>
        )}
      </PendingList>
    </BrowseProvider>
  );
}
