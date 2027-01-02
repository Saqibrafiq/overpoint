'use client';

import { Check, Clock, Play, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { MatchInnings, MatchOutcome, MatchState } from '@/domain/events/state';
import { ballsLeft } from '@/domain/innings/rates';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { TeamMonogram } from '@/shared/ui/cricket/team-monogram';
import { useRate } from '@/shared/ui/cricket/use-rate';
import { oversText } from '../domain/match-view';
import type { SyncStatus } from '../sync/sync-runner';
import { useMatch, useNames } from './match-context';
import { boxStyle, Fact, Message } from './message';
import { ScreenFrame } from './screen-frame';

function TeamScore({ innings }: { innings: MatchInnings }) {
  const t = useTranslations('scoring.board');
  const names = useNames();
  const { state, batting } = innings;
  return (
    <div className="flex items-center gap-3">
      <TeamMonogram team={names.team(batting)} side={batting === 'home' ? 'a' : 'b'} />
      <span className="min-w-0 flex-1 font-medium break-words">{names.team(batting)}</span>
      <span className="font-mono font-medium">
        {state.runs}/{state.wickets}
      </span>
      <span className="font-mono text-mono-sm text-fg-muted">
        {t('bowlerOvers', { overs: oversText(state) })}
      </span>
    </div>
  );
}

function Highlights({ innings: { state } }: { innings: MatchInnings }) {
  const t = useTranslations('scoring.break');
  const names = useNames();
  const [batter] = state.batters.toSorted((a, b) => b.runs - a.runs);
  const [bowler] = state.bowlers.toSorted((a, b) => b.wickets - a.wickets || a.runs - b.runs);
  const offTheBat = state.batters.reduce((sum, { runs }) => sum + runs, 0);
  return (
    <dl className="flex flex-col gap-3">
      {batter && (
        <Fact
          label={names.player(batter.player)}
          value={`${String(batter.runs)} (${String(batter.balls)})`}
        />
      )}
      {bowler && (
        <Fact
          label={names.player(bowler.player)}
          value={`${String(bowler.wickets)}/${String(bowler.runs)}`}
        />
      )}
      <Fact label={t('extras')} value={String(state.runs - offTheBat)} />
    </dl>
  );
}

interface ScreenProps {
  title: string;
  subtitle: string | undefined;
  back: ReactNode;
  aside: ReactNode;
  notice: ReactNode;
  undoButton: ReactNode;
  correctButton: ReactNode;
}

interface BreakProps extends ScreenProps {
  innings: MatchInnings;
  chasing: string;
  target: number;
  /** Overs the chase can have, which rain may have changed since. */
  overs: number;
  onStart: () => void;
}

export function InningsBreak({
  innings,
  chasing,
  target,
  overs,
  onStart,
  undoButton,
  correctButton,
  ...frame
}: BreakProps) {
  const t = useTranslations('scoring.break');
  const formatRate = useRate();
  return (
    <ScreenFrame
      {...frame}
      footer={
        <>
          <Button size="lg" onClick={onStart}>
            <Play aria-hidden />
            {t('start')}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            {correctButton}
            {undoButton}
          </div>
        </>
      }
    >
      <Message
        icon={<Clock aria-hidden />}
        title={t('title', { team: chasing, target })}
        description={t('rate', {
          rate: formatRate(target / overs),
          overs,
        })}
      >
        <div className={boxStyle}>
          <TeamScore innings={innings} />
          <Highlights innings={innings} />
        </div>
      </Message>
    </ScreenFrame>
  );
}

function useResult(outcome: MatchOutcome) {
  const t = useTranslations('cricket.outcome');
  const names = useNames();
  if (outcome.type === 'win') {
    return t(outcome.by, { team: names.team(outcome.winner), margin: outcome.margin });
  }
  if (outcome.type === 'awarded') return t('awarded', { team: names.team(outcome.winner) });
  return t(outcome.type === 'tie' ? 'tie' : 'noResult');
}

interface ResultProps extends ScreenProps {
  match: MatchState;
  outcome: MatchOutcome;
  sync: SyncStatus;
}

export function MatchResult({
  match,
  outcome,
  sync,
  undoButton,
  correctButton,
  ...frame
}: ResultProps) {
  const t = useTranslations('scoring.result');
  const { clubId } = useMatch();
  const last = match.innings.at(-1)?.state;
  const isChased = outcome.type === 'win' && outcome.by === 'wickets';
  const sentences = [
    isChased && last && t('ballsLeft', { count: ballsLeft(last) }),
    t(sync.state === 'saved' ? 'saved' : 'notSaved'),
  ].filter(Boolean);

  return (
    <ScreenFrame
      {...frame}
      footer={
        <>
          <Button size="lg" asChild>
            <Link href={`/club/${clubId}/matches`}>
              <Check aria-hidden />
              {t('finish')}
            </Link>
          </Button>
          <div className="grid grid-cols-2 gap-2">
            {correctButton}
            {undoButton}
          </div>
        </>
      }
    >
      <Message
        icon={<Trophy aria-hidden />}
        title={useResult(outcome)}
        description={sentences.join(' ')}
      >
        <div className={boxStyle}>
          {match.innings.map((innings) => (
            <TeamScore key={innings.batting} innings={innings} />
          ))}
        </div>
        <p className="text-sm text-fg-muted">{t('check')}</p>
      </Message>
    </ScreenFrame>
  );
}
