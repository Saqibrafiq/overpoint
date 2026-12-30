'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from '@/shared/i18n/navigation';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { CommandItem } from '@/shared/ui/command';
import type { SearchState } from '../hooks/use-match-search';
import { useMatchDetails } from './match-details';

function ResultItem({ match, onLeave }: { match: MatchSummary; onLeave: () => void }) {
  const router = useRouter();
  const { title, outcome, date, href } = useMatchDetails(match);
  return (
    <CommandItem
      value={match.id}
      onSelect={() => {
        onLeave();
        router.push(href);
      }}
    >
      <span className="flex min-w-0 flex-1 flex-col py-2">
        <span className="truncate font-medium">{title}</span>
        <span className="truncate text-xs text-fg-muted">{outcome}</span>
      </span>
      <span className="font-mono text-xs whitespace-nowrap text-fg-muted">{date}</span>
    </CommandItem>
  );
}

interface SearchResultsProps {
  search: SearchState;
  onShowAll: (q: string) => void;
  onLeave: () => void;
}

/** The matches found, and the way to all of them. */
export function SearchResults({ search, onShowAll, onLeave }: SearchResultsProps) {
  const t = useTranslations('matches.search');
  if (search.status !== 'found' || search.total === 0) return null;
  const { matches, total, q } = search;
  return (
    <>
      {matches.map((match) => (
        <ResultItem key={match.id} match={match} onLeave={onLeave} />
      ))}
      <CommandItem
        value="show-all"
        onSelect={() => {
          onShowAll(q);
        }}
      >
        <span className="font-medium text-fg-accent">{t('showAll', { count: total })}</span>
      </CommandItem>
    </>
  );
}

function useStatusText(search: SearchState) {
  const t = useTranslations('matches.search');
  if (search.status === 'idle') return t('hint');
  if (search.status === 'loading') return t('searching');
  if (search.status === 'failed') return t('failed');
  return search.total === 0 ? t('none', { query: search.q }) : null;
}

/** What is going on while there are no results to show. */
export function SearchStatus({ search }: { search: SearchState }) {
  const text = useStatusText(search);
  return (
    <div role="status">
      {text && <p className="p-6 text-center text-sm text-fg-muted">{text}</p>}
    </div>
  );
}
