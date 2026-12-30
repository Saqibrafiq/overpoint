import { countsInOver, countsAsWicket } from '@/domain/delivery/delivery';
import type { EventPayloads, MatchEventType, Side } from '@/domain/events/events';
import { resolveHistory, type PlayEvent } from '@/domain/events/history';
import type { MatchInnings, MatchState } from '@/domain/events/state';
import { type BowlingError, checkBowler } from '@/domain/innings/bowling';
import type { BowlerCard, InningsState } from '@/domain/innings/state';
import { targetFor } from '@/domain/match/match';
import { type EventError, canApply } from '@/domain/validate/can-apply';
import type { Result } from '@/domain/result';

/** An event that has no number yet. */
export type EventDraft<Type extends MatchEventType = MatchEventType> = {
  [T in Type]: { type: T; payload: EventPayloads[T] };
}[Type];

const nextNumber = (match: MatchState | null) => (match?.events.at(-1)?.sequence ?? 0) + 1;

/** The match with one more event, without saving it. */
export function preview(
  match: MatchState | null,
  draft: EventDraft,
  id = 'preview',
): Result<MatchState, EventError> {
  return canApply(match, { ...draft, id, sequence: nextNumber(match) });
}

export const opponentOf = (side: Side): Side => (side === 'home' ? 'away' : 'home');

export type Screen = 'start' | 'bowler' | 'pad' | 'break' | 'result';

/** What the scorer has to do now. */
export function screenOf(match: MatchState | null, bowler: string | null): Screen {
  if (match?.outcome) return 'result';
  const state = match?.innings.at(-1)?.state;
  if (!state) return 'start';
  if (state.end) return 'break';
  return bowler === null ? 'bowler' : 'pad';
}

/** Who bats next. The team that won the toss chose; after that the teams take turns. */
export function battingNext({ toss }: Pick<MatchState, 'toss'>, inningsPlayed: number): Side {
  const first = toss.decision === 'bat' ? toss.winner : opponentOf(toss.winner);
  return inningsPlayed === 0 ? first : opponentOf(first);
}

/** Batters who can still come in, in batting order. Someone who retired hurt can return. */
export function waitingBatters(match: MatchState): string[] {
  const innings = match.innings.at(-1);
  if (!innings) return [];
  const { batters, ends } = innings.state;
  const isOut = (id: string) =>
    batters.some(
      ({ player, dismissal }) => player === id && dismissal && countsAsWicket(dismissal),
    );
  return match.lineups[innings.batting].filter(
    (id) => id !== ends.striker && id !== ends.nonStriker && !isOut(id),
  );
}

/** What the team that bats next needs to win. Null before the first innings. */
export function targetOf(match: MatchState | null): number | null {
  const first = match?.innings[0];
  return first ? targetFor(first.state, match.revisedTarget ?? undefined) : null;
}

export interface BowlerOption {
  player: string;
  card: BowlerCard | undefined;
  /** Why this player can't bowl the next over. */
  problem: BowlingError | null;
}

/** Everyone who could bowl. Those who can come first, and among them those who already have. */
export function bowlerOptions(match: MatchState): BowlerOption[] {
  const innings = match.innings.at(-1);
  if (!innings) return [];
  const { state, batting } = innings;
  const options = match.lineups[opponentOf(batting)].map((player) => ({
    player,
    card: state.bowlers.find((card) => card.player === player),
    problem: checkBowler(state, player),
  }));
  const rank = ({ card, problem }: BowlerOption) => (card ? 0 : 1) + (problem && !card ? 1 : 0);
  return options.toSorted((a, b) => rank(a) - rank(b) || Number(!!a.problem) - Number(!!b.problem));
}

/** The balls of one over, the first over being zero. */
export function ballsOfOver({ balls, state }: MatchInnings, over: number) {
  let legalBalls = 0;
  return balls.filter(({ delivery }) => {
    const index = Math.floor(legalBalls / state.rules.ballsPerOver);
    if (countsInOver(delivery, state.rules)) legalBalls += 1;
    return index === over;
  });
}

/** Overs as cricketers write them: 14.3 is fourteen overs and three balls. */
export const oversText = ({ completedOvers, currentOver }: InningsState) =>
  currentOver.legalBalls > 0
    ? `${String(completedOvers)}.${String(currentOver.legalBalls)}`
    : String(completedOvers);

export const bowlerOversText = (legalBalls: number, ballsPerOver = 6) => {
  const rest = legalBalls % ballsPerOver;
  const overs = String(Math.floor(legalBalls / ballsPerOver));
  return rest > 0 ? `${overs}.${String(rest)}` : overs;
};

/** The last thing that undo would take back. The start of the match itself stays. */
export function lastPlay(match: MatchState | null): PlayEvent | null {
  const history = resolveHistory(match?.events ?? []);
  const last = history.ok ? history.value.at(-1) : undefined;
  return last && last.type !== 'match_started' ? last : null;
}
