import { useState } from 'react';
import { locate, type Position, type Replay } from '../domain/replay';

/**
 * Lets a section show an earlier innings than the one being played. It returns to the live one as
 * soon as the replay moves to another innings. Later innings are never offered.
 */
export function useViewedInnings(replay: Replay, position: Position) {
  const live = position.innings.index;
  const [choice, setChoice] = useState({ live, viewed: live });
  const viewed = choice.live === live ? Math.min(choice.viewed, live) : live;
  const innings = replay.innings[viewed] ?? position.innings;

  return {
    options: replay.innings.slice(0, live + 1),
    viewed: viewed === live ? position : locate(replay, innings.firstStep + innings.balls.length),
    isLive: viewed === live,
    view: (index: number) => {
      setChoice({ live, viewed: index });
    },
  };
}
