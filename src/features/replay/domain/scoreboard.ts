import { ballsLeft, requiredRate, runRate, runsNeeded } from '@/domain/innings/rates';
import type { InningsState } from '@/domain/innings/state';
import { locate, type Position, type Replay, type ReplayInnings, type Side } from './replay';
import { oversText } from './scorecard';

interface SideScore {
  runs: number;
  wickets: number;
  maxWickets: number;
  overs: string;
  rate: number;
}

interface BoardSide {
  side: Side;
  team: string;
  isBatting: boolean;
  /** Null until the team bats. */
  score: SideScore | null;
}

export type Situation =
  | { type: 'setting'; rate: number; ballsLeft: number }
  | { type: 'chase'; needed: number; ballsLeft: number; rate: number | null }
  /** The target is null if rain changed it without a record. */
  | { type: 'break'; target: number | null; balls: number }
  /** Scores are level, and a super over follows. */
  | { type: 'tied' }
  | { type: 'result' };

function toScore(state: InningsState): SideScore {
  return {
    runs: state.runs,
    wickets: state.wickets,
    maxWickets: state.rules.maxWickets,
    overs: oversText(state),
    rate: runRate(state),
  };
}

function isOver({ innings, balls }: Position) {
  return balls === innings.balls.length;
}

/** What the scoreboard knows about an innings at this moment, without looking ahead. */
function stateAt(innings: ReplayInnings, position: Position) {
  if (innings.index > position.innings.index) return undefined;
  return innings.index === position.innings.index ? position.state : innings.states.at(-1);
}

function boardSide(replay: Replay, position: Position, side: Side): BoardSide {
  const { superOver } = position.innings;
  const innings = replay.innings.find(
    (candidate) => candidate.side === side && candidate.superOver === superOver,
  );
  const state = innings && stateAt(innings, position);
  return {
    side,
    team: replay.teams[side],
    isBatting: position.innings === innings && !isOver(position),
    score: state ? toScore(state) : null,
  };
}

function findBreak({ innings }: Replay, position: Position): Situation {
  const next = innings[position.innings.index + 1];
  const start = next?.states[0];
  if (!next || !start) return { type: 'result' };
  if (next.superOver !== position.innings.superOver) return { type: 'tied' };
  return { type: 'break', target: start.target, balls: ballsLeft(start) };
}

function findSituation(replay: Replay, position: Position): Situation {
  if (isOver(position)) return findBreak(replay, position);
  const { state } = position;
  const needed = runsNeeded(state);
  const balls = ballsLeft(state);
  if (needed === null) return { type: 'setting', rate: runRate(state), ballsLeft: balls };
  return { type: 'chase', needed, ballsLeft: balls, rate: requiredRate(state) };
}

/** The pair at the crease. It starts at nothing as soon as a wicket falls. */
function findPartnership(position: Position) {
  if (isOver(position)) return null;
  const { ends, partnerships, wickets } = position.state;
  const isTogether = ends.striker !== null && ends.nonStriker !== null;
  const { runs = 0, balls = 0 } = (isTogether ? partnerships.at(-1) : undefined) ?? {};
  return { runs, balls, wicket: wickets + 1 };
}

/** The scoreboard at one step of the match. It never gives away what happens later. */
export function scoreboard(replay: Replay, step: number) {
  const position = locate(replay, step);
  return {
    sides: [boardSide(replay, position, 'a'), boardSide(replay, position, 'b')] as const,
    superOver: position.innings.superOver,
    situation: findSituation(replay, position),
    partnership: findPartnership(position),
  };
}
