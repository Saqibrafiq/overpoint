import type { Delivery, Dismissal, DismissalKind } from '../delivery/delivery';
import { applyDelivery, startInnings } from '../innings/innings';
import type { InningsRules, InningsState } from '../innings/state';

const t20: InningsRules = { ballsPerOver: 6, maxOvers: 20, maxWickets: 10 };

/** A dot ball from Cole to Asha, with Bela at the other end, unless told otherwise. */
export function ball(changes: Partial<Delivery> = {}): Delivery {
  return {
    batter: 'asha',
    nonStriker: 'bela',
    bowler: 'cole',
    batterRuns: 0,
    extras: {},
    dismissals: [],
    ...changes,
  };
}

export function out(kind: DismissalKind, playerOut = 'asha'): { dismissals: Dismissal[] } {
  return { dismissals: [{ kind, playerOut, fielders: [] }] };
}

export function play(state: InningsState, ...deliveries: Delivery[]): InningsState {
  return deliveries.reduce((current, delivery) => {
    const result = applyDelivery(current, delivery);
    if (!result.ok) throw new Error(result.error);
    return result.value;
  }, state);
}

export const repeat = (count: number, delivery: Delivery) =>
  Array.from({ length: count }, () => delivery);

/** Loses the given number of wickets, one per ball, each time to a new batter. */
export function collapse(wickets: number, first = 1) {
  return Array.from({ length: wickets }, (_, index) => {
    const batter = `batter-${String(first + index)}`;
    return ball({ batter, ...out('bowled', batter) });
  });
}

export function innings(rules: Partial<InningsRules> = {}, target: number | null = null) {
  return startInnings({ ...t20, ...rules }, target);
}
