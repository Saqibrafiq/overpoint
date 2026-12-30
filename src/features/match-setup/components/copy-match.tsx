'use client';

import { Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { MatchTime, useFormatName } from './match-text';
import { useSetup } from './setup-context';

/** More than this is hard to choose from, and the latest matches are the most alike. */
const maxMatches = 10;

/** Starts from an earlier match (FR-MS-06). */
export function CopyMatch() {
  const t = useTranslations('matchSetup.copy');
  const formatName = useFormatName();
  const { club, matches } = useSetup();

  return (
    <div className="flex items-center gap-4 rounded-md bg-subtle p-4">
      <Copy aria-hidden className="size-5 shrink-0 text-fg-muted" />
      <div className="flex min-w-0 flex-1 flex-col text-sm">
        <p className="font-medium">{t('title')}</p>
        <p className="text-fg-muted">{t('hint')}</p>
      </div>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm">
            {t('choose')}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription className="text-sm">{t('description')}</DialogDescription>
          <ul className="flex flex-col gap-2">
            {matches.slice(0, maxMatches).map((match) => (
              <li key={match.id}>
                <Link
                  href={`/club/${club.id}/matches/new?copy=${match.id}`}
                  replace
                  className="flex flex-col rounded-sm border bg-subtle px-4 py-3 focus-ring transition-colors hover:bg-hover"
                >
                  <span className="font-medium break-words">{match.opponentName}</span>
                  <span className="text-sm text-fg-muted">
                    <MatchTime startsAt={match.startsAt} /> · {formatName(match.oversPerInnings)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
