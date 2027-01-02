import { type Delivery, type Dismissal, isBowlerWicket } from '@/domain/delivery/delivery';
import type { MatchEvent, ScoredBall } from '@/domain/events/events';
import { foldEvents } from '@/domain/events/fold';
import { resolveHistory } from '@/domain/events/history';
import type { MatchState } from '@/domain/events/state';
import type { Ends } from '@/domain/innings/state';
import type { Crease } from './balls';
import { ballsOfOver, type EventDraft, preview } from './match-view';

type BallEvent = MatchEvent<'delivery_recorded'>;

/** A ball that was scored earlier, and the match as it was just before it. */
export interface EarlierBall {
  event: BallEvent;
  before: MatchState;
  /** The other balls of the same over, in order. */
  over: BallEvent[];
  /** All balls after it in the innings. */
  later: BallEvent[];
}

const isBall = (event: MatchEvent): event is BallEvent => event.type === 'delivery_recorded';

export function findBall(match: MatchState, eventId: string): EarlierBall | null {
  const history = resolveHistory(match.events);
  if (!history.ok) return null;
  const played = history.value;
  const index = played.findIndex(({ id }) => id === eventId);
  const event = played[index];
  const before = foldEvents(played.slice(0, Math.max(index, 0)));
  if (!event || !isBall(event) || !before.ok || !before.value) return null;

  const rest = played.slice(index + 1);
  const nextInnings = rest.findIndex(({ type }) => type === 'innings_started');
  const number = before.value.innings.length - 1;
  const innings = match.innings[number];
  const completed = before.value.innings[number]?.state.completedOvers ?? 0;
  const inOver = new Set(innings && ballsOfOver(innings, completed).map((ball) => ball.eventId));
  return {
    event,
    before: before.value,
    over: played.filter(isBall).filter(({ id }) => id !== eventId && inOver.has(id)),
    later: (nextInnings === -1 ? rest : rest.slice(0, nextInnings)).filter(isBall),
  };
}

/** The same ball with other people involved. Wickets go to whoever now bowls and faces. */
export function withCrease(ball: ScoredBall, crease: Crease): ScoredBall {
  const old = ball.delivery;
  const dismissals = old.dismissals.map((dismissal): Dismissal => {
    if (!isBowlerWicket(dismissal)) return dismissal;
    const isOwnCatch = dismissal.kind === 'caught and bowled';
    const fielders = isOwnCatch ? [crease.bowler] : dismissal.fielders;
    const isCatch = dismissal.kind === 'caught' && fielders[0] === crease.bowler;
    return {
      kind: isCatch ? 'caught and bowled' : dismissal.kind,
      playerOut: crease.batter,
      fielders,
    };
  });
  return { ...ball, delivery: { ...old, ...crease, dismissals } };
}

const creaseIn = ({ batter, nonStriker, bowler }: Delivery): Crease => ({
  batter,
  nonStriker,
  bowler,
});

const endsAfter = ({ before }: EarlierBall, ball: ScoredBall, id: string): Ends | null => {
  const next = foldEvents([
    ...before.events,
    { id, sequence: 0, type: 'delivery_recorded', payload: ball },
  ]);
  return next.ok ? (next.value?.innings.at(-1)?.state.ends ?? null) : null;
};

/** Someone else stayed in, so every later ball is theirs. */
function rename(ball: ScoredBall, from: string, to: string): ScoredBall {
  const name = <Id extends string | null>(id: Id) => (id === from ? to : id);
  const { delivery, incomingBatter } = ball;
  return {
    ...ball,
    ...(incomingBatter !== undefined && { incomingBatter: name(incomingBatter) }),
    delivery: {
      ...delivery,
      batter: name(delivery.batter),
      nonStriker: name(delivery.nonStriker),
      dismissals: delivery.dismissals.map((dismissal) => ({
        ...dismissal,
        playerOut: name(dismissal.playerOut),
      })),
    },
  };
}

const swapEnds = (ball: ScoredBall): ScoredBall => {
  const { batter, nonStriker, bowler } = ball.delivery;
  if (nonStriker === null) return ball;
  return withCrease(ball, { batter: nonStriker, nonStriker: batter, bowler });
};

const idsIn = ({ striker, nonStriker }: Ends) => [striker, nonStriker].filter((id) => id !== null);

/** The player who is in now, and who was there by mistake. */
function findReplaced(was: Ends, is: Ends) {
  const [from, ...others] = idsIn(was).filter((id) => !idsIn(is).includes(id));
  const to = idsIn(is).find((id) => !idsIn(was).includes(id));
  return from && to && others.length === 0 ? { from, to } : null;
}

/** The balls up to the next wicket: after that, the scorer saw who was facing. */
function untilWicket(balls: readonly BallEvent[]) {
  const wicket = balls.findIndex(({ payload }) => payload.delivery.dismissals.length > 0);
  return wicket === -1 ? balls : balls.slice(0, wicket);
}

interface Consequence {
  was: Ends;
  is: Ends;
  replaced: ReturnType<typeof findReplaced>;
}

/** The balls for which the wrong batter was facing. */
function ballsToSwap({ event, over }: EarlierBall, { was, is, replaced }: Consequence) {
  const laterInOver = over.filter(({ sequence }) => sequence > event.sequence);
  const facing = replaced?.from === was.striker ? replaced.to : was.striker;
  // If the scorer already had the right batter facing, there is nothing left to swap.
  const isExpected = laterInOver[0]?.payload.delivery.batter === was.striker;
  return isExpected && is.striker !== facing ? untilWicket(laterInOver) : [];
}

/** What a correction means for the balls after it, by event. */
function followUp(earlier: EarlierBall, ball: ScoredBall): Map<string, ScoredBall> {
  const was = endsAfter(earlier, earlier.event.payload, earlier.event.id);
  const is = endsAfter(earlier, ball, earlier.event.id);
  if (!was || !is) return new Map();

  const replaced = findReplaced(was, is);
  const changed = new Map(
    replaced
      ? earlier.later.map(({ id, payload }) => [id, rename(payload, replaced.from, replaced.to)])
      : [],
  );
  for (const { id, payload } of ballsToSwap(earlier, { was, is, replaced })) {
    changed.set(id, swapEnds(changed.get(id) ?? payload));
  }
  return changed;
}
/** One bowler bowls the whole over, so the other balls change with this one. */
function otherBowler({ event, over }: EarlierBall, ball: ScoredBall) {
  const was = event.payload.delivery.bowler;
  const { bowler } = ball.delivery;
  if (bowler === was) return [];
  return over.filter(({ payload }) => payload.delivery.bowler === was).map(({ id }) => id);
}

export interface CorrectionPlan {
  draft: EventDraft<'delivery_corrected'>;
  /** The match with the correction. */
  next: MatchState;
  /** Later balls that now have the other batter facing. */
  swapped: string[];
}

/**
 * Replaces an earlier ball, and with it the balls that only went wrong because of it. Null if
 * what was scored afterwards contradicts it.
 */
export function planCorrection(
  match: MatchState,
  earlier: EarlierBall,
  ball: ScoredBall,
): CorrectionPlan | null {
  const { event, over, later } = earlier;
  const balls = new Map([event, ...over, ...later].map(({ id, payload }) => [id, payload]));
  const changed = new Map([[event.id, ball], ...followUp(earlier, ball)]);
  for (const id of otherBowler(earlier, ball)) {
    const current = changed.get(id) ?? balls.get(id);
    if (!current) continue;
    const crease = { ...creaseIn(current.delivery), bowler: ball.delivery.bowler };
    changed.set(id, withCrease(current, crease));
  }
  const corrections = [...changed].map(([eventId, changedBall]) => ({
    eventId,
    ball: changedBall,
  }));
  const draft: EventDraft<'delivery_corrected'> = {
    type: 'delivery_corrected',
    payload: { corrections },
  };
  const next = preview(match, draft);
  if (!next.ok) return null;
  const isSwapped = (id: string) => {
    const was = balls.get(id)?.delivery;
    return was !== undefined && changed.get(id)?.delivery.batter === was.nonStriker;
  };
  return {
    draft,
    next: next.value,
    swapped: [...changed.keys()].filter((id) => id !== event.id && isSwapped(id)),
  };
}

export interface Change {
  /** Null for the total of the team. */
  player: string | null;
  was: string;
  is: string;
}

/** Every score of a match, with a key that stays the same after a correction. */
function listScores({ innings }: MatchState) {
  const scores = innings.flatMap(({ state }, index) => {
    const key = (kind: string, player = '') => [String(index), kind, player].join(':');
    const text = (runs: number, other: number) => ({ runs: String(runs), other: String(other) });
    const total = text(state.runs, state.wickets);
    return [
      { key: key('total'), player: null, score: `${total.runs}/${total.other}` },
      ...state.batters.map(({ player, runs, balls }) => {
        const card = text(runs, balls);
        return { key: key('bat', player), player, score: `${card.runs} (${card.other})` };
      }),
      ...state.bowlers.map(({ player, runs, wickets }) => {
        const card = text(runs, wickets);
        return { key: key('bowl', player), player, score: `${card.other}/${card.runs}` };
      }),
    ];
  });
  return new Map(scores.map(({ key, ...entry }) => [key, entry]));
}

const nothing = '–';

/** Every score that a correction changes. */
export function listChanges(match: MatchState, next: MatchState): Change[] {
  const was = listScores(match);
  const is = listScores(next);
  return [...new Map([...was, ...is])]
    .map(([key, { player }]) => ({
      player,
      was: was.get(key)?.score ?? nothing,
      is: is.get(key)?.score ?? nothing,
    }))
    .filter((change) => change.was !== change.is);
}
