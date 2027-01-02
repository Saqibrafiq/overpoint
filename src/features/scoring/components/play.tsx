'use client';

import { ChevronLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import type { MatchState } from '@/domain/events/state';
import { Link } from '@/shared/i18n/navigation';
import { useOnline } from '@/shared/lib/use-online';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { createBall, creaseOf } from '../domain/balls';
import type { EventDraft } from '../domain/match-view';
import type { Scoring } from '../hooks/use-scoring';
import { ExtrasSheet } from './extras-sheet';
import { useMatch, useNames } from './match-context';
import { ScoringPad } from './scoring-pad';
import { Scoreboard } from './scoreboard';
import { ScreenFrame } from './screen-frame';
import { SyncNotice } from './sync-status';
import { UndoButton } from './undo-button';
import { WicketScreen } from './wicket-screen';

export function BackLink() {
  const t = useTranslations('scoring');
  const { clubId } = useMatch();
  return (
    <Button variant="ghost" size="icon-lg" className="-ml-3" asChild>
      <Link href={`/club/${clubId}/matches`} aria-label={t('back')}>
        <ChevronLeft aria-hidden />
      </Link>
    </Button>
  );
}

/** Balls that could not be saved, and balls that wait. Both stay until they are solved. */
export function Notices({ scoring }: { scoring: Scoring }) {
  const errors = useTranslations('errors.messages');
  const isOnline = useOnline();
  return (
    <>
      {scoring.failure && (
        <p role="alert" className="rounded-sm bg-danger-subtle px-3 py-2 text-sm">
          {errors(scoring.failure)}
        </p>
      )}
      <SyncNotice sync={scoring.sync} isOnline={isOnline} onRetry={scoring.syncNow} />
    </>
  );
}

interface PlayProps {
  scoring: Scoring;
  match: MatchState;
  bowler: string;
  aside: ReactNode;
}

/** While balls are bowled: the score and the pad, with a sheet or a screen for the rest. */
export function Play({ scoring, match, bowler, aside }: PlayProps) {
  const names = useNames();
  const { competition } = useMatch();
  const [open, setOpen] = useState<'extras' | 'wicket' | null>(null);
  const innings = match.innings.at(-1);
  if (!innings) return null;
  const crease = creaseOf(innings.state, bowler, scoring.isSwapped);

  const save = (draft: EventDraft, options = { isSwapped: false }) => {
    setOpen(null);
    void scoring.record([draft], options);
  };
  const close = () => {
    setOpen(null);
  };

  if (open === 'wicket') {
    return <WicketScreen match={match} crease={crease} onSave={save} onClose={close} />;
  }
  return (
    <ScreenFrame
      title={names.title}
      subtitle={competition ?? undefined}
      back={<BackLink />}
      aside={aside}
      notice={<Notices scoring={scoring} />}
    >
      <Scoreboard innings={innings} crease={crease} />
      <ScoringPad
        onRuns={(runs) => {
          void scoring.record((now) => {
            const state = now.match?.innings.at(-1)?.state;
            // A faster tap just ended the over or the innings: this ball needs a bowler first.
            if (!state || state.end || state.completedOvers !== innings.state.completedOvers) {
              return [];
            }
            const facing = creaseOf(state, bowler, now.isSwapped);
            const delivery = createBall(facing, { kind: 'normal', runs }, match.rules);
            return [{ type: 'delivery_recorded', payload: { delivery } }];
          });
        }}
        onExtras={() => {
          setOpen('extras');
        }}
        onWicket={() => {
          setOpen('wicket');
        }}
        onSwap={scoring.swapEnds}
        canSwap={crease.nonStriker !== null}
        undoButton={
          <UndoButton lastPlay={scoring.lastPlay} undo={scoring.undo} className="h-14 px-3" />
        }
      />
      <Dialog open={open === 'extras'} onOpenChange={close}>
        <ExtrasSheet match={match} crease={crease} onSave={save} />
      </Dialog>
    </ScreenFrame>
  );
}
