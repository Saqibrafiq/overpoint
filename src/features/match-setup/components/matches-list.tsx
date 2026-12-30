'use client';

import { CalendarDays, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { EmptyState } from '@/shared/ui/feedback/empty-state';
import { groups, matchesIn } from '../domain/overview';
import type { MatchSummary } from '../server/read-matches';
import { MatchRow, type MatchRowProps } from './match-row';

const filters = ['all', ...groups] as const;

interface MatchesListProps extends Omit<MatchRowProps, 'match'> {
  matches: readonly MatchSummary[];
}

function NewMatch({ clubId }: { clubId: string }) {
  const t = useTranslations('matchSetup.list');
  return (
    <Button size="lg" asChild>
      <Link href={`/club/${clubId}/matches/new`}>
        <Plus aria-hidden />
        {t('new')}
      </Link>
    </Button>
  );
}

/** The matches of a club, by what happens next (FR-MS). */
export function MatchesList({ club, matches, canEdit }: MatchesListProps) {
  const t = useTranslations('matchSetup.list');
  const [filter, setFilter] = useQueryState(
    'show',
    parseAsStringLiteral(filters).withDefault('all'),
  );
  const shown = groups
    .filter((group) => filter === 'all' || filter === group)
    .map((group) => ({ group, matches: matchesIn(group, matches) }))
    .filter((section) => section.matches.length > 0);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col">
          <h1 className="text-h4 lg:text-h1">{t('title')}</h1>
          <Link
            href={`/club/${club.id}`}
            className="w-fit rounded-xs break-words text-fg-muted underline-offset-4 focus-ring hover:underline"
          >
            {club.name}
          </Link>
        </div>
        {canEdit && <NewMatch clubId={club.id} />}
      </div>
      <div role="group" aria-label={t('filter')} className="flex flex-wrap gap-2">
        {filters.map((name) => (
          <Chip key={name} selected={filter === name} onClick={() => void setFilter(name)}>
            {t(`filters.${name}`)}
          </Chip>
        ))}
      </div>
      {shown.map((section) => (
        <section
          key={section.group}
          aria-labelledby={`matches-${section.group}`}
          className="flex flex-col gap-3"
        >
          <h2 id={`matches-${section.group}`} className="text-h4">
            {t(`groups.${section.group}`)}{' '}
            <span className="ml-1 font-mono text-mono-sm font-normal text-fg-muted">
              {section.matches.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-3">
            {section.matches.map((match) => (
              <MatchRow key={match.id} match={match} club={club} canEdit={canEdit} />
            ))}
          </ul>
        </section>
      ))}
      {shown.length === 0 && (
        <Card>
          <EmptyState
            headingLevel="h2"
            icon={<CalendarDays aria-hidden />}
            title={t(`empty.${filter}`)}
            description={t(canEdit ? 'empty.scorer' : 'empty.member')}
          />
        </Card>
      )}
    </>
  );
}
