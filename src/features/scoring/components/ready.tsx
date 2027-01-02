'use client';

import { useState } from 'react';
import type { MatchState } from '@/domain/events/state';
import { type EventDraft, opponentOf, screenOf, targetOf } from '../domain/match-view';
import type { Scoring } from '../hooks/use-scoring';
import { CorrectBalls } from './correct-balls';
import { CorrectButton } from './correct-button';
import { useMatch, useNames } from './match-context';
import { InningsBreak, MatchResult } from './message-screens';
import { More } from './more';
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
  const undoChoice = () => {
    setChosen(undefined);
  };
  const current = state?.currentOver.bowlers.at(-1);
  if (current !== undefined) return { bowler: current, choose };
  if (chosen?.over !== over) return { bowler: null, choose };
  return { bowler: chosen.player, choose, undoChoice };
}

interface FrameOptions {
  onCorrect: () => void;
  onChangeBowler?: (() => void) | undefined;
}

/** What stays the same on every screen between the balls. */
function useFrame({ scoring, match }: ReadyProps, options: FrameOptions) {
  const { competition } = useMatch();
  return {
    title: useNames().title,
    subtitle: competition ?? undefined,
    back: <BackLink />,
    aside: (
      <>
        <SyncChip sync={scoring.sync} />
        {match && !match.outcome && (
          <More
            {...options}
            match={match}
            sync={scoring.sync}
            onSave={(draft) => void scoring.record([draft])}
          />
        )}
      </>
    ),
    notice: <Notices scoring={scoring} />,
    undoButton: <UndoButton lastPlay={scoring.lastPlay} undo={scoring.undo} variant="ghost" />,
    correctButton: <CorrectButton onClick={options.onCorrect} />,
  };
}

type Frame = ReturnType<typeof useFrame>;

/** After an innings: the break or the start of the next one, or the result. */
function BetweenInnings({ scoring, match, frame }: ReadyProps & { frame: Frame }) {
  const names = useNames();
  const [isStarting, setIsStarting] = useState(false);
  const innings = match?.innings.at(-1);

  if (match?.outcome) {
    return <MatchResult {...frame} match={match} outcome={match.outcome} sync={scoring.sync} />;
  }
  if (match && innings && !isStarting) {
    return (
      <InningsBreak
        {...frame}
        innings={innings}
        chasing={names.team(opponentOf(innings.batting))}
        target={targetOf(match) ?? 0}
        overs={match.rules.oversPerInnings}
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
  const [isCorrecting, setIsCorrecting] = useState(false);
  const { bowler, choose, undoChoice } = useBowler(match);
  const correct = () => {
    setIsCorrecting(true);
  };
  const frame = useFrame({ scoring, match }, { onCorrect: correct, onChangeBowler: undoChoice });
  const screen = screenOf(match, bowler);

  if (match && isCorrecting) {
    const close = () => {
      setIsCorrecting(false);
    };
    return (
      <CorrectBalls
        match={match}
        onClose={close}
        onSave={(draft) => {
          close();
          void scoring.record([draft]);
        }}
      />
    );
  }
  if (match && screen === 'pad' && bowler !== null) {
    return <Play scoring={scoring} match={match} bowler={bowler} aside={frame.aside} />;
  }
  if (match && screen === 'bowler') {
    return <NextBowler match={match} {...frame} onPick={choose} />;
  }
  return <BetweenInnings scoring={scoring} match={match} frame={frame} />;
}
