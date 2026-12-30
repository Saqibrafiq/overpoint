'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { useRouter } from '@/shared/i18n/navigation';
import { Command, CommandInput, CommandList } from '@/shared/ui/command';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/shared/ui/dialog';
import { Kbd } from '@/shared/ui/kbd';
import { maxSearchLength } from '../domain/query';
import { useMatchSearch } from '../hooks/use-match-search';
import { useSearchShortcut } from '../hooks/use-search-shortcut';
import { serializeMatchQuery } from '../search-params';
import { SearchResults, SearchStatus } from './search-results';

function SearchPanel({ onLeave }: { onLeave: () => void }) {
  const t = useTranslations('matches.search');
  const router = useRouter();
  const [text, setText] = useState('');
  const search = useMatchSearch(text);

  return (
    // The server has already filtered, so the menu shows whatever it gets.
    <Command label={t('label')} shouldFilter={false} className="border-0">
      <CommandInput
        value={text}
        onValueChange={setText}
        maxLength={maxSearchLength}
        placeholder={t('placeholder')}
        className="pr-10"
      />
      <SearchStatus search={search} />
      <CommandList label={t('label')} className="p-0 [&>div]:p-2">
        <SearchResults
          search={search}
          onLeave={onLeave}
          onShowAll={(q) => {
            onLeave();
            router.push(`${serializeMatchQuery('/', { q })}#matches`);
          }}
        />
      </CommandList>
    </Command>
  );
}

/** Looks like a search field and opens the search. */
export function SearchDialog() {
  const t = useTranslations('matches.search');
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => {
    setIsOpen(true);
  }, []);
  useSearchShortcut(open);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex h-13 w-full items-center gap-3 rounded-sm border bg-subtle px-4 text-left text-base text-fg-muted focus-ring transition-colors hover:bg-hover"
        >
          <Search aria-hidden className="size-5 shrink-0" />
          <span className="flex-1 truncate">{t('placeholder')}</span>
          <Kbd aria-hidden className="hidden md:inline-flex">
            /
          </Kbd>
        </button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="gap-0 overflow-hidden p-0"
        closeClassName="top-1.5 right-1.5"
      >
        <DialogTitle className="sr-only">{t('label')}</DialogTitle>
        <SearchPanel
          onLeave={() => {
            setIsOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
