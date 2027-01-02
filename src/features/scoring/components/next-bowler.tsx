'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { countsAsWicket, totalRuns } from '@/domain/delivery/delivery';
import type { MatchState } from '@/domain/events/state';
import { ballsLeft, runsNeeded } from '@/domain/innings/rates';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { ChoiceCard } from '@/shared/ui/choice-card';
import {
  ballsOfOver,
  type BowlerOption,
  bowlerOptions,
  bowlerOversText,
} from '../domain/match-view';
import { useNames } from './match-context';
import { OverBalls } from './scoreboard';
import { ScreenFrame } from './screen-frame';

function useBowlerText(match: MatchState) {
  const t = useTranslations('scoring.bowler');
  const max = match.rules.maxOversPerBowler;
  return ({ card, problem }: BowlerOption) => {
    if (problem === 'consecutive-overs') return t('justBowled');
    if (problem === 'bowler-limit-reached') return t('allBowled', { max: max ?? 0 });
    if (!card) return t('notBowled');
    const overs = bowlerOversText(card.legalBalls);
    return max === null ? t('bowled', { overs }) : t('bowledOf', { overs, max });
  };
}

interface NextBowlerProps {
  match: MatchState;
  back: ReactNode;
  notice: ReactNode;
  aside: ReactNode;
  undoButton: ReactNode;
  onPick: (bowler: string) => void;
}

/** After every over: what it brought, and who bowls the next one (FR-SC-06). */
export function NextBowler({ match, undoButton, onPick, ...frame }: NextBowlerProps) {
  const t = useTranslations('scoring.bowler');
  const names = useNames();
  const describe = useBowlerText(match);
  const [picked, setPicked] = useState<string | null>(null);
  const innings = match.innings.at(-1);
  if (!innings) return null;

  const { state, batting } = innings;
  const balls = ballsOfOver(innings, state.completedOvers - 1);
  const deliveries = balls.map(({ delivery }) => delivery);
  const summary = {
    runs: deliveries.reduce((sum, delivery) => sum + totalRuns(delivery), 0),
    wickets: deliveries.flatMap(({ dismissals }) => dismissals).filter(countsAsWicket).length,
  };
  const needed = runsNeeded(state);
  const score = `${names.team(batting)} ${String(state.runs)}/${String(state.wickets)}`;
  const next = state.completedOvers + 1;

  return (
    <ScreenFrame
      title={t('title', { over: state.completedOvers })}
      subtitle={
        needed === null ? score : t('chase', { score, runs: needed, balls: ballsLeft(state) })
      }
      back={frame.back}
      notice={frame.notice}
      aside={frame.aside}
      footer={
        <>
          <Button
            size="lg"
            disabled={!picked}
            onClick={() => {
              if (picked) onPick(picked);
            }}
          >
            {t('start', { over: next })}
          </Button>
          {undoButton}
        </>
      }
    >
      {balls.length > 0 && (
        <Card className="gap-3 rounded-md p-4 md:p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate">{state.previousBowlers.map(names.player).join(', ')}</p>
            <p className="shrink-0 text-sm text-fg-muted">{t('summary', summary)}</p>
          </div>
          <div className="flex">
            <OverBalls balls={balls} />
          </div>
        </Card>
      )}
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t('who', { over: next })}</legend>
        {bowlerOptions(match).map((option) => (
          <ChoiceCard
            key={option.player}
            type="radio"
            name="bowler"
            title={names.player(option.player)}
            description={describe(option)}
            disabled={option.problem !== null}
            checked={option.player === picked}
            onChange={() => {
              setPicked(option.player);
            }}
          >
            {option.card && (
              <span className="font-mono font-medium">
                {option.card.wickets}/{option.card.runs}
              </span>
            )}
          </ChoiceCard>
        ))}
      </fieldset>
    </ScreenFrame>
  );
}
