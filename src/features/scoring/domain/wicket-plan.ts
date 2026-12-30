import type { ScoredBall } from '@/domain/events/events';
import type { MatchState } from '@/domain/events/state';
import { type Crease, createWicket, type Wicket } from './balls';
import { preview, waitingBatters } from './match-view';

export interface WicketPlan {
  ball: ScoredBall;
  /** Batters who can come in. Empty if the innings is over, or if the last one goes on alone. */
  waiting: string[];
  /** The two at the crease afterwards, the one who faces first. */
  pair: string[];
  score: { runs: number; wickets: number };
}

/** What a wicket leads to: who is left, who faces, and the score. Null if it isn't possible. */
export function planWicket(
  match: MatchState,
  crease: Crease,
  { incoming, ...wicket }: Wicket & { incoming: string | null },
): WicketPlan | null {
  const delivery = createWicket(crease, wicket, match.rules);
  const out = preview(match, { type: 'delivery_recorded', payload: { delivery } });
  const state = out.ok ? out.value.innings.at(-1)?.state : undefined;
  if (!out.ok || !state) return null;

  const score = { runs: state.runs, wickets: state.wickets };
  const waiting = state.end ? [] : waitingBatters(out.value);
  const next = waiting.find((id) => id === incoming) ?? waiting[0];
  if (next === undefined) return { ball: { delivery }, waiting, pair: [], score };
  const { striker, nonStriker } = state.ends;
  return {
    ball: { delivery, incomingBatter: next },
    waiting,
    pair: [striker ?? next, nonStriker ?? next],
    score,
  };
}
