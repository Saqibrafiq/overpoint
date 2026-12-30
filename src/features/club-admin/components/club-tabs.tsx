'use client';

import { CalendarDays } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { ClubContext, type ClubContextValue } from './club-context';
import { ClubForm } from './club-form';
import { Members } from './members';
import { Players } from './players';
import { Teams } from './teams';

const sections = { players: Players, teams: Teams, members: Members, settings: ClubForm };
const names = ['players', 'teams', 'members', 'settings'] as const;
const namesForMembers = ['players', 'teams'] as const;

/** The club page. Members look, admins change things. */
export function ClubTabs(props: ClubContextValue) {
  const t = useTranslations('club');
  const visible = props.isAdmin ? names : namesForMembers;
  const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(visible).withDefault('players'));

  return (
    <ClubContext value={props}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="min-w-0 text-h1 text-balance break-words">{props.club.name}</h1>
        <Button variant="secondary" asChild>
          <Link href={`/club/${props.club.id}/matches`}>
            <CalendarDays aria-hidden />
            {t('matches')}
          </Link>
        </Button>
      </div>
      <Tabs value={tab} onValueChange={(name) => void setTab(name as typeof tab)}>
        <TabsList aria-label={t('sections')}>
          {visible.map((name) => (
            <TabsTrigger key={name} value={name}>
              {t(`${name}.tab`)}
            </TabsTrigger>
          ))}
        </TabsList>
        {visible.map((name) => {
          const Section = sections[name];
          return (
            <TabsContent key={name} value={name}>
              <Section />
            </TabsContent>
          );
        })}
      </Tabs>
    </ClubContext>
  );
}
