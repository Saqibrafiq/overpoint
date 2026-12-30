'use client';

import { useQueryStates } from 'nuqs';
import { createContext, type ReactNode, use, useMemo, useTransition } from 'react';
import type { MatchQuery } from '../domain/query';
import { matchQueryParsers } from '../search-params';

type Changes = Partial<{ [Key in keyof MatchQuery]: MatchQuery[Key] | null }>;

interface BrowseContextValue {
  query: MatchQuery;
  /** True while the server prepares the new list. */
  isPending: boolean;
  /** Changes the search or filters and starts at the first page again. */
  change: (changes: Changes) => void;
  clear: () => void;
  showMore: () => void;
}

const BrowseContext = createContext<BrowseContextValue | null>(null);

export function useBrowse() {
  const value = use(BrowseContext);
  if (!value) throw new Error('useBrowse needs a BrowseProvider');
  return value;
}

/** Keeps the search, filters and order in the URL, so that a view can be shared. */
export function BrowseProvider({ children }: { children: ReactNode }) {
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useQueryStates(matchQueryParsers, { shallow: false, startTransition });

  const value = useMemo(
    () => ({
      query,
      isPending,
      change: (changes: Changes) => {
        void setQuery({ ...changes, pages: null }, { history: 'push' });
      },
      clear: () => {
        void setQuery(null, { history: 'push' });
      },
      showMore: () => {
        void setQuery({ pages: query.pages + 1 });
      },
    }),
    [query, isPending, setQuery],
  );
  return <BrowseContext value={value}>{children}</BrowseContext>;
}
