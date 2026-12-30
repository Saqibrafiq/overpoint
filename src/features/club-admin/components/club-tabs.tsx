'use client';

import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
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
      <h1 className="text-h1 text-balance break-words">{props.club.name}</h1>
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
