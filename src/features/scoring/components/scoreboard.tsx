import { Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { MatchInnings } from '@/domain/events/state';
import { ballsLeft, requiredRate, runRate, runsNeeded } from '@/domain/innings/rates';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { ballMark } from '@/shared/ui/cricket/ball-mark';
import { BallMarker } from '@/shared/ui/cricket/ball-marker';
import { useRate } from '@/shared/ui/cricket/use-rate';
import type { Crease } from '../domain/balls';
import { ballsOfOver, bowlerOversText, oversText } from '../domain/match-view';
import { useNames } from './match-context';

function Score({ innings }: { innings: MatchInnings }) {
  const t = useTranslations('scoring.board');
  const formatRate = useRate();
  const names = useNames();
  const { state, batting } = innings;
  const needed = runsNeeded(state);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-4">
        <p className="font-mono text-display font-semibold">
          <span className="sr-only">{names.team(batting)}: </span>
          {state.runs}/{state.wickets}
        </p>
        <p className="text-right">
          <span className="block font-mono text-base">
            {t('overs', { overs: oversText(state) })}
          </span>
          <span className="text-sm text-fg-muted">{t('of', { overs: state.rules.maxOvers })}</span>
        </p>
      </div>
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 truncate font-medium text-fg-accent">
          {needed === null
            ? t('batting', { team: names.team(batting) })
            : t('chase', { runs: needed, balls: ballsLeft(state) })}
        </p>
        <p className="shrink-0 font-mono text-mono-sm text-fg-muted">
          {needed === null
            ? t('runRate', { rate: formatRate(runRate(state)) })
            : t('requiredRate', { rate: formatRate(requiredRate(state)) })}
        </p>
      </div>
    </div>
  );
}

interface PlayerRowProps {
  name: ReactNode;
  value: string;
  detail: string;
  isFacing?: boolean;
}

function PlayerRow({ name, value, detail, isFacing = false }: PlayerRowProps) {
  return (
    <li className={cn('flex h-12 items-center gap-3 px-4', isFacing && 'bg-accent-subtle')}>
      <span className="flex min-w-0 flex-1 items-center gap-2">{name}</span>
      <span className="font-mono font-medium">{value}</span>
      <span className="font-mono text-mono-sm text-fg-muted">{detail}</span>
    </li>
  );
}

function AtTheCrease({ innings: { state }, crease }: BoardProps) {
  const t = useTranslations('scoring.board');
  const names = useNames();
  const { batter, nonStriker, bowler } = crease;
  // In the order they came in, so they keep their places and only the mark moves.
  const place = (id: string) => {
    const index = state.batters.findIndex(({ player }) => player === id);
    return index === -1 ? state.batters.length : index;
  };
  const pair = [state.ends.striker, state.ends.nonStriker]
    .filter((id) => id !== null)
    .toSorted((a, b) => place(a) - place(b));
  const card = state.bowlers.find(({ player }) => player === bowler);

  const batterRow = (id: string) => {
    const { runs = 0, balls = 0 } = state.batters.find(({ player }) => player === id) ?? {};
    const isFacing = id === batter;
    return (
      <PlayerRow
        key={id}
        isFacing={isFacing}
        name={
          <>
            {isFacing && <Zap aria-hidden className="size-4 shrink-0 text-fg-accent" />}
            <span className={cn('truncate', isFacing && 'font-medium')}>{names.player(id)}</span>
            {isFacing && nonStriker && <span className="sr-only">({t('facing')})</span>}
          </>
        }
        value={String(runs)}
        detail={`(${String(balls)})`}
      />
    );
  };

  return (
    <ul className="divide-y overflow-hidden rounded-md border bg-surface">
      {pair.map(batterRow)}
      <PlayerRow
        name={<span className="truncate">{t('bowling', { name: names.player(bowler) })}</span>}
        value={`${String(card?.wickets ?? 0)}/${String(card?.runs ?? 0)}`}
        detail={t('bowlerOvers', { overs: bowlerOversText(card?.legalBalls ?? 0) })}
      />
    </ul>
  );
}

/** The balls of the current over (FR-SC-11). */
function CurrentOver({ innings }: { innings: MatchInnings }) {
  const t = useTranslations('scoring.board');
  const { state } = innings;
  const balls = ballsOfOver(innings, state.completedOvers);
  const toCome = state.rules.ballsPerOver - state.currentOver.legalBalls;

  return (
    <div className="flex items-start justify-between gap-3">
      <p className="flex h-8 shrink-0 items-center gap-2 text-sm text-fg-muted">
        {t('over', { number: state.completedOvers + 1 })}
        {state.isFreeHit && <Badge tone="accent">{t('freeHit')}</Badge>}
      </p>
      <OverBalls balls={balls} toCome={toCome} />
    </div>
  );
}

interface OverBallsProps {
  balls: MatchInnings['balls'];
  toCome?: number;
}

export function OverBalls({ balls, toCome = 0 }: OverBallsProps) {
  const t = useTranslations('scoring.board');
  const marks = balls.map(({ eventId, delivery }) => ({ eventId, mark: ballMark(delivery) }));
  return (
    <ol aria-label={t('balls')} className="flex flex-wrap justify-end gap-1.5">
      {marks.map(({ eventId, mark }) => (
        <li key={eventId}>
          <BallMarker mark={mark} />
          <span className="sr-only">{mark.kind === 'dot' ? '0' : mark.label}</span>
        </li>
      ))}
      {Array.from({ length: toCome }, (_, index) => (
        <li key={index} aria-hidden className="size-8 rounded-full border" />
      ))}
    </ol>
  );
}

interface BoardProps {
  innings: MatchInnings;
  crease: Crease;
}

export function Scoreboard({ innings, crease }: BoardProps) {
  return (
    <div className="flex flex-col gap-4">
      <Score innings={innings} />
      <AtTheCrease innings={innings} crease={crease} />
      <CurrentOver innings={innings} />
    </div>
  );
}
