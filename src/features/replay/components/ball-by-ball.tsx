'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Card, CardHeader, CardTitle } from '@/shared/ui/card';
import { ballMark } from '@/shared/ui/cricket/ball-mark';
import { BallMarker, BallToCome } from '@/shared/ui/cricket/ball-marker';
import { OverStrip } from '@/shared/ui/cricket/over-strip';
import { type OverSummary, oversUpTo } from '../domain/overs';
import type { Position, Replay } from '../domain/replay';
import { useViewedInnings } from '../hooks/use-viewed-innings';
import { useCricketText } from '@/shared/ui/cricket/use-cricket-text';
import { InningsSwitch } from './innings-switch';

interface BallByBallProps {
  replay: Replay;
  position: Position;
  onJump: (step: number) => void;
}

const shownOvers = 3;

interface OverProps {
  over: OverSummary;
  step: number;
  isCurrent: boolean;
  onJump: (step: number) => void;
}

function Over({ over, step, isCurrent, onJump }: OverProps) {
  const t = useTranslations('replay.balls');
  const { outcome } = useCricketText();
  const { runs, wickets, ballsToCome } = over;
  const cost = t(ballsToCome > 0 ? 'soFar' : 'runs', { count: runs });

  return (
    <OverStrip
      title={t('over', { number: over.index + 1 })}
      subtitle={over.bowlers.join(', ')}
      summary={[cost, wickets > 0 && t('wickets', { count: wickets })].filter(Boolean).join(' · ')}
      isCurrent={isCurrent}
    >
      {over.balls.map((ball) => (
        <li key={ball.step} className="flex">
          <button
            type="button"
            aria-current={ball.step === step ? 'step' : undefined}
            onClick={() => {
              onJump(ball.step);
            }}
            className="rounded-full focus-ring transition-opacity hover:opacity-80"
          >
            <span className="sr-only">
              {t('jump', { label: ball.label, ball: outcome(ball.delivery) })}
            </span>
            <BallMarker mark={ballMark(ball.delivery)} isCurrent={ball.step === step} />
          </button>
        </li>
      ))}
      {Array.from({ length: ballsToCome }, (_, index) => (
        <li key={`to-come-${String(index)}`} aria-hidden className="flex">
          <BallToCome />
        </li>
      ))}
    </OverStrip>
  );
}

function AtTheCrease({ position }: { position: Position }) {
  const t = useTranslations('replay.balls');
  const { ends, currentOver, end } = position.state;
  const [bowler] = currentOver.bowlers.slice(-1);
  if (end) return null;
  const texts = [
    bowler && t('bowling', { player: bowler }),
    ends.striker && t('onStrike', { player: ends.striker }),
  ];
  return <p className="text-sm text-fg-muted">{texts.filter(Boolean).join(' · ')}</p>;
}

/** Every ball so far, the latest over first. */
export function BallByBall({ replay, position, onJump }: BallByBallProps) {
  const t = useTranslations('replay.balls');
  const innings = useViewedInnings(replay, position);
  const [showsAll, setShowsAll] = useState(false);
  const { viewed, isLive } = innings;
  const overs = oversUpTo(viewed.innings, viewed.balls).reverse();

  return (
    <Card>
      <CardHeader className="flex-wrap">
        <CardTitle>{t('title')}</CardTitle>
        {isLive && <AtTheCrease position={position} />}
      </CardHeader>
      <InningsSwitch {...innings} />
      <div className="flex flex-col gap-1">
        {overs.slice(0, showsAll ? undefined : shownOvers).map((over, index) => (
          <Over
            key={over.index}
            over={over}
            step={position.step}
            isCurrent={isLive && index === 0}
            onJump={onJump}
          />
        ))}
      </div>
      {overs.length > shownOvers && (
        <Button
          variant="ghost"
          size="sm"
          className="w-fit"
          aria-expanded={showsAll}
          onClick={() => {
            setShowsAll(!showsAll);
          }}
        >
          {showsAll ? t('showFewer') : t('showAll', { count: overs.length })}
        </Button>
      )}
    </Card>
  );
}
