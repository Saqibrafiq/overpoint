'use client';

import { ChevronDown, ChevronLeft, Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { MatchState } from '@/domain/events/state';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { ballMark } from '@/shared/ui/cricket/ball-mark';
import { BallMarker } from '@/shared/ui/cricket/ball-marker';
import { findBall } from '../domain/correction';
import { type EventDraft, numberBalls } from '../domain/match-view';
import { EditBall } from './edit-ball';
import { useBallText, useNames } from './match-context';
import { ScreenFrame } from './screen-frame';

const shownAtFirst = 2;

/** The overs of the match with their balls, the latest first. */
function listOvers(match: MatchState) {
  return match.innings
    .flatMap((innings, index) => {
      const balls = numberBalls(innings);
      return [...new Set(balls.map(({ over }) => over))].map((over) => ({
        over,
        batting: innings.batting,
        isCurrentInnings: index === match.innings.length - 1,
        balls: balls.filter((ball) => ball.over === over).toReversed(),
      }));
    })
    .toReversed();
}

interface CorrectBallsProps {
  match: MatchState;
  onSave: (draft: EventDraft) => void;
  onClose: () => void;
}

/** Any ball that was scored so far can be corrected (FR-SC-08). */
export function CorrectBalls({ match, onSave, onClose }: CorrectBallsProps) {
  const t = useTranslations('scoring.correct');
  const names = useNames();
  const describe = useBallText();
  const [showsAll, setShowsAll] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const overs = listOvers(match);
  const earlier = picked === null ? null : findBall(match, picked);

  return (
    <ScreenFrame
      title={t('title')}
      subtitle={t('hint')}
      back={
        <Button
          variant="ghost"
          size="icon-lg"
          className="-ml-3"
          aria-label={t('back')}
          onClick={onClose}
        >
          <ChevronLeft aria-hidden />
        </Button>
      }
    >
      {overs.slice(0, showsAll ? overs.length : shownAtFirst).map((entry) => {
        const { over, batting, balls, isCurrentInnings } = entry;
        const bowlers = new Set(balls.map(({ delivery }) => names.player(delivery.bowler)));
        const title = isCurrentInnings
          ? t('over', { over: over + 1 })
          : t('overOf', { over: over + 1, team: names.team(batting) });
        return (
          <section key={`${batting}-${String(over)}`} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-sans text-sm font-medium">{title}</h2>
              <p className="text-sm text-fg-muted">{[...bowlers].join(', ')}</p>
            </div>
            <ul className="divide-y overflow-hidden rounded-md border bg-surface">
              {balls.map(({ eventId, label, delivery }) => (
                <li key={eventId}>
                  <button
                    type="button"
                    className="flex min-h-13 w-full items-center gap-3 px-4 text-left focus-ring -outline-offset-2 hover:bg-hover"
                    onClick={() => {
                      setPicked(eventId);
                    }}
                  >
                    <span className="w-9 shrink-0 font-mono text-mono-sm text-fg-muted">
                      {label}
                    </span>
                    <BallMarker mark={ballMark(delivery)} />
                    <span className="min-w-0 flex-1 py-2 break-words">
                      {names.player(delivery.batter)}, {describe(delivery)}
                    </span>
                    <Pencil aria-hidden className="size-5 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!showsAll && overs.length > shownAtFirst && (
        <Button
          variant="ghost"
          size="lg"
          onClick={() => {
            setShowsAll(true);
          }}
        >
          <ChevronDown aria-hidden />
          {t('showOlder')}
        </Button>
      )}
      <Dialog
        open={earlier !== null}
        onOpenChange={() => {
          setPicked(null);
        }}
      >
        {earlier && <EditBall match={match} earlier={earlier} onSave={onSave} />}
      </Dialog>
    </ScreenFrame>
  );
}
