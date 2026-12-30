'use client';

import { useMemo } from 'react';
import type { MatchFile } from '@/shared/match-data/schema';
import { MatchTransition } from '@/shared/ui/motion/match-transition';
import { createReplay, locate, refAt } from '../domain/replay';
import { scoreboard } from '../domain/scoreboard';
import { usePlayer } from '../hooks/use-player';
import { useShortcuts } from '../hooks/use-shortcuts';
import { Announcer } from './announcer';
import { BallByBall } from './ball-by-ball';
import { MatchHeading } from './match-heading';
import { PlayerBar } from './player-bar';
import { ShareButton, ShortcutsButton } from './replay-actions';
import { Scoreboard } from './scoreboard';
import { Scorecard } from './scorecard';

/** A match, ball by ball. Everything on the page shows the match at the current ball. */
export function Replay({ match }: { match: MatchFile }) {
  const replay = useMemo(() => createReplay(match), [match]);
  const player = usePlayer(replay);
  useShortcuts(player);
  const position = locate(replay, player.step);

  return (
    <>
      <MatchHeading match={match}>
        <ShareButton ball={refAt(replay, player.step)} />
        <ShortcutsButton />
      </MatchHeading>
      <MatchTransition id={match.id}>
        <Scoreboard board={scoreboard(replay, player.step)} match={match} />
      </MatchTransition>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-3 lg:items-start lg:gap-6">
        <div className="contents lg:col-span-2 lg:flex lg:flex-col lg:gap-6">
          <PlayerBar player={player} position={position} lastStep={replay.lastStep} />
          <BallByBall replay={replay} position={position} onJump={player.moveTo} />
        </div>
        <Scorecard replay={replay} position={position} />
      </div>
      <Announcer replay={replay} position={position} isPlaying={player.isPlaying} />
    </>
  );
}
