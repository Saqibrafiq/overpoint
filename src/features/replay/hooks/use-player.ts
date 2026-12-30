import { useQueryState } from 'nuqs';
import { useEffect, useState } from 'react';
import { overStep, refAt, type Replay, stepFromRef } from '../domain/replay';
import { replayParsers } from '../search-params';

export const speeds = ['0.5', '1', '2', '4'] as const;
export type Speed = (typeof speeds)[number];

const ballDuration = 1200;

/**
 * Where the replay is and how it moves. The URL holds the ball, so every ball has a link. While
 * playing, the position is kept here and goes to the URL once the replay pauses.
 */
export function usePlayer(replay: Replay) {
  const [ref, setRef] = useQueryState('ball', replayParsers.ball);
  const [playingStep, setPlayingStep] = useState<number | null>(null);
  const [speed, setSpeed] = useState<Speed>('1');
  const isPlaying = playingStep !== null;
  const step = playingStep ?? stepFromRef(replay, ref);

  const pauseAt = (next: number) => {
    setPlayingStep(null);
    void setRef(refAt(replay, next));
  };

  const moveTo = (next: number) => {
    const inside = Math.min(Math.max(next, 0), replay.lastStep);
    if (isPlaying && inside < replay.lastStep) setPlayingStep(inside);
    else pauseAt(inside);
  };

  useEffect(() => {
    if (playingStep === null) return;
    const timer = setTimeout(
      () => {
        const next = playingStep + 1;
        setPlayingStep(next < replay.lastStep ? next : null);
        if (next >= replay.lastStep) void setRef(refAt(replay, next));
      },
      ballDuration / Number(speed),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [playingStep, replay, setRef, speed]);

  // The page is kept when the visitor leaves it. It must not go on playing on their return.
  useEffect(
    () => () => {
      setPlayingStep(null);
    },
    [],
  );

  return {
    step,
    isPlaying,
    speed,
    setSpeed,
    moveTo,
    moveBall: (direction: 1 | -1) => {
      moveTo(step + direction);
    },
    moveOver: (direction: 1 | -1) => {
      moveTo(overStep(replay, step, direction));
    },
    toggle: () => {
      if (isPlaying) pauseAt(step);
      else setPlayingStep(step === replay.lastStep ? 0 : step);
    },
  };
}

export type Player = ReturnType<typeof usePlayer>;
