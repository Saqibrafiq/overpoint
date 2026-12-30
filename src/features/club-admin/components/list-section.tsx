'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Card, CardHeader, CardTitle } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';

interface ListSectionProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

export function ListSection({ title, action, children }: ListSectionProps) {
  return (
    <Card>
      <CardHeader className="min-h-10">
        <CardTitle>{title}</CardTitle>
        {action}
      </CardHeader>
      {children}
    </Card>
  );
}

interface RowProps {
  title: ReactNode;
  details?: ReactNode;
  /** Next to the text, or below it on phones. */
  badges?: ReactNode;
  /** Buttons at the end. */
  children?: ReactNode;
}

export function Row({ title, details, badges, children }: RowProps) {
  return (
    <li className="flex items-center gap-3 border-t py-3 first:border-t-0">
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-medium break-words">{title}</span>
          {details && <span className="text-sm break-words text-fg-muted">{details}</span>}
        </div>
        {badges && <div className="flex gap-2">{badges}</div>}
      </div>
      {children}
    </li>
  );
}

interface ArchivableListProps<Item> {
  items: Item[];
  /** Shown while there is nothing in use. */
  empty: ReactNode;
  children: (item: Item) => ReactNode;
}

/** Shows what is in use, or what is archived. */
export function ArchivableList<Item extends { archivedAt: string | null }>({
  items,
  empty,
  children,
}: ArchivableListProps<Item>) {
  const t = useTranslations('club.archive');
  const [wantsArchive, setWantsArchive] = useState(false);
  const archived = items.filter((item) => item.archivedAt !== null);
  // The last archived one may have been restored just now.
  const showsArchive = wantsArchive && archived.length > 0;
  const shown = showsArchive ? archived : items.filter((item) => item.archivedAt === null);

  return (
    <>
      {archived.length > 0 && (
        <div>
          <Chip
            selected={showsArchive}
            onClick={() => {
              setWantsArchive(!showsArchive);
            }}
          >
            {t('show', { count: archived.length })}
          </Chip>
        </div>
      )}
      {shown.length > 0 ? <ul>{shown.map(children)}</ul> : empty}
    </>
  );
}
