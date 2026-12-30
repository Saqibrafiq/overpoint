import { useEffect, useState } from 'react';
import type { z } from 'zod';
import { fetchJson } from '@/shared/lib/fetch';
import { useDebounced } from '@/shared/lib/use-debounced';
import { searchResponseSchema } from '../search-response';

type Found = z.infer<typeof searchResponseSchema> & { status: 'found'; q: string };
type Answer = Found | { status: 'failed'; q: string };
export type SearchState = { status: 'idle' } | { status: 'loading' } | Answer;

/** Searches as the visitor types. Older results stay until newer ones arrive. */
export function useMatchSearch(text: string): SearchState {
  const q = text.trim();
  const debounced = useDebounced(q);
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    if (!debounced) return;
    const controller = new AbortController();
    const search = async () => {
      const url = `/api/matches?${new URLSearchParams({ q: debounced }).toString()}`;
      const { signal } = controller;
      const result = await fetchJson(url, searchResponseSchema, { retries: 1, signal });
      if (signal.aborted) return;
      setAnswer(
        result.ok
          ? { status: 'found', q: debounced, ...result.value }
          : { status: 'failed', q: debounced },
      );
    };
    void search();
    return () => {
      controller.abort();
    };
  }, [debounced]);

  if (!q) return { status: 'idle' };
  if (!answer) return { status: 'loading' };
  // Nothing found for an older text says nothing about the new one.
  const isOutdated = answer.q !== q && (answer.status === 'failed' || answer.total === 0);
  return isOutdated ? { status: 'loading' } : answer;
}
