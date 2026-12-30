'use client';

import { useState } from 'react';
import type { MatchState } from '@/domain/events/state';
import { type EventDraft, opponentOf, screenOf, targetOf } from '../domain/match-view';
import type { Scoring } from '../hooks/use-scoring';
import { useMatch, useNames } from './match-context';
import { InningsBreak, MatchResult } from './message-screens';
import { NextBowler } from './next-bowler';
import { BackLink, Notices, Play } from './play';
import { StartInnings } from './start-innings';
import { SyncChip } from './sync-status';
import { UndoButton } from './undo-button';

interface ReadyProps {
  scoring: Scoring;
  match: MatchState | null;
}

/** The bowler of this over. Between overs it is the one just chosen, until the first ball says it. */
function useBowler(match: MatchState | null) {
  const [chosen, setChosen] = useState<{ over: string; player: string }>();
  const state = match?.innings.at(-1)?.state;
  const over = `${String(match?.innings.length)}-${String(state?.completedOvers)}`;
  const choose = (player: string) => {
    setChosen({ over, player });
  };
  const next = chosen?.over === over ? chosen.player : null;
  return { bowler: state?.currentOver.bowlers.at(-1) ?? next, choose };
}

/** What stays the same on every screen between the balls. */
function useFrame(scoring: Scoring) {
  const { competition } = useMatch();
  return {
    title: useNames().title,
    subtitle: competition ?? undefined,
    back: <BackLink />,
    aside: <SyncChip sync={scoring.sync} />,
    notice: <Notices scoring={scoring} />,
    undoButton: <UndoButton lastPlay={scoring.lastPlay} undo={scoring.undo} variant="ghost" />,
  };
}

/** After an innings: the break or the start of the next one, or the result. */
function BetweenInnings({ scoring, match }: ReadyProps) {
  const names = useNames();
  const frame = useFrame(scoring);
  const [isStarting, setIsStarting] = useState(false);
  const innings = match?.innings.at(-1);

  if (match?.outcome) {
    return <MatchResult {...frame} match={match} outcome={match.outcome} sync={scoring.sync} />;
  }
  if (innings && !isStarting) {
    return (
      <InningsBreak
        {...frame}
        innings={innings}
        chasing={names.team(opponentOf(innings.batting))}
        target={targetOf(match) ?? 0}
        onStart={() => {
          setIsStarting(true);
        }}
      />
    );
  }
  return (
    <StartInnings
      match={match}
      target={targetOf(match)}
      back={frame.back}
      notice={frame.notice}
      onStart={(drafts: EventDraft[]) => void scoring.record(drafts)}
    />
  );
}

/** The right screen for the state of the match. */
export function Ready({ scoring, match }: ReadyProps) {
  const { back, notice, undoButton } = useFrame(scoring);
  const { bowler, choose } = useBowler(match);
  const screen = screenOf(match, bowler);

  if (match && screen === 'pad' && bowler !== null) {
    return <Play scoring={scoring} match={match} bowler={bowler} />;
  }
  if (match && screen === 'bowler') {
    return (
      <NextBowler
        match={match}
        back={back}
        notice={notice}
        undoButton={undoButton}
        onPick={choose}
      />
    );
  }
  return <BetweenInnings scoring={scoring} match={match} />;
}
