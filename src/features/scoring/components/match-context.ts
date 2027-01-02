'use client';

import { useTranslations } from 'next-intl';
import { createContext, use } from 'react';
import type { Delivery } from '@/domain/delivery/delivery';
import type { Side } from '@/domain/events/events';
import { teamCode } from '@/shared/lib/team-code';
import { useCricketText } from '@/shared/ui/cricket/use-cricket-text';
import { substitute } from '../domain/balls';
import type { ScoringMatch } from '../server/read-match';

export const MatchContext = createContext<ScoringMatch | null>(null);

export function useMatch() {
  const match = use(MatchContext);
  if (!match) throw new Error('useMatch needs a MatchContext');
  return match;
}

/** Events only know ids. These are the names that go with them. */
export function useNames() {
  const t = useTranslations('scoring.names');
  const { players, teams } = useMatch();
  return {
    player: (id: string) => {
      if (id === substitute) return t('substitute');
      const player = players[id];
      return player?.name ?? t('unnamed', { number: player?.position ?? 0 });
    },
    team: (side: Side) => teams[side],
    title: t('title', { home: teamCode(teams.home), away: teamCode(teams.away) }),
  };
}

/** What happened on a ball, in words. */
export function useBallText() {
  const { outcome } = useCricketText();
  const names = useNames();
  return (delivery: Delivery) =>
    outcome({
      ...delivery,
      bowler: names.player(delivery.bowler),
      dismissals: delivery.dismissals.map(({ kind, playerOut, fielders }) => ({
        kind,
        playerOut: names.player(playerOut),
        fielders: fielders.map(names.player),
      })),
    });
}
