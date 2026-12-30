'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useDebouncedCallback } from '@/shared/lib/use-debounced';
import { maxSearchLength } from '../domain/query';
import { useBrowse } from './browse-context';

/** Edits the search that the list shows. Appears with the first search and then stays. */
export function ListSearch() {
  const t = useTranslations('matches.search');
  const { query, change } = useBrowse();
  const [text, setText] = useState(query.q ?? '');
  const [isShown, setIsShown] = useState(query.q !== null);
  const [applied, setApplied] = useState(query.q);
  const [sent, setSent] = useState(query.q);

  const send = useDebouncedCallback((value: string) => {
    const q = value.trim() || null;
    setSent(q);
    change({ q });
  });

  // The search can also change elsewhere: by the dialog, a suggestion or the back button. What
  // this field sent itself must not replace what the visitor has typed since.
  if (applied !== query.q) {
    setApplied(query.q);
    if (query.q !== null) setIsShown(true);
    if (query.q !== sent) {
      setSent(query.q);
      setText(query.q ?? '');
    }
  }

  if (!isShown) return null;
  return (
    <label className="flex h-12 items-center gap-3 rounded-sm border bg-subtle px-4 focus-within:border-focus">
      <Search aria-hidden className="size-5 shrink-0 text-fg-muted" />
      <span className="sr-only">{t('label')}</span>
      <input
        type="search"
        value={text}
        maxLength={maxSearchLength}
        placeholder={t('placeholder')}
        onChange={(event) => {
          setText(event.target.value);
          send(event.target.value);
        }}
        className="h-full w-full bg-transparent text-base text-fg outline-none placeholder:text-fg-faint"
      />
    </label>
  );
}
