import type { Delivery, DismissalKind } from '../delivery/delivery';
import type { EventPayloads, MatchEvent, MatchEventType } from '../events/events';
import type { MatchState } from '../events/state';
import { checkBowler } from '../innings/bowling';
import { type ClubRules, clubRulePresets } from '../match/club-rules';
import { canApply } from '../validate/can-apply';

type Draft<Type extends MatchEventType = MatchEventType> = {
  [T in Type]: { type: T; payload: EventPayloads[T] };
}[Type];

const team = (prefix: string, size: number) =>
  Array.from({ length: size }, (_, index) => `${prefix}${String(index + 1)}`);

/** Numbers the event after the ones the match already has: e1, e2 and so on. */
export function numbered(match: MatchState | null, draft: Draft): MatchEvent {
  const sequence = (match?.events.length ?? 0) + 1;
  return { ...draft, id: `e${String(sequence)}`, sequence };
}

export function record(match: MatchState | null, ...drafts: Draft[]): MatchState {
  const [draft, ...rest] = drafts;
  if (!draft) {
    if (!match) throw new Error('no events');
    return match;
  }
  const next = canApply(match, numbered(match, draft));
  if (!next.ok) throw new Error(`${next.error.eventId}: ${next.error.reason}`);
  return rest.length > 0 ? record(next.value, ...rest) : next.value;
}

/** Why an event is refused, or null if it is accepted. */
export function refusal(match: MatchState | null, draft: Draft) {
  const next = canApply(match, numbered(match, draft));
  return next.ok ? null : next.error.reason;
}

interface Setup extends Partial<ClubRules> {
  home?: number;
  away?: number;
}

/** Home (h1, h2…) won the toss and bats first against away (a1, a2…). */
export function matchStarted({ home, away, ...changes }: Setup = {}): Draft<'match_started'> {
  const rules = { ...clubRulePresets.t20, ...changes };
  const lineups = {
    home: team('h', home ?? rules.playersPerSide),
    away: team('a', away ?? rules.playersPerSide),
  };
  const payload = { rules, lineups, toss: { winner: 'home', decision: 'bat' } } as const;
  return { type: 'match_started', payload };
}

export const firstInnings: Draft = {
  type: 'innings_started',
  payload: { batting: 'home', striker: 'h1', nonStriker: 'h2', bowler: 'a11' },
};
export const secondInnings: Draft = {
  type: 'innings_started',
  payload: { batting: 'away', striker: 'a1', nonStriker: 'a2', bowler: 'h11' },
};

/** A match with the first innings under way. */
export const underWay = (setup: Setup = {}) => record(null, matchStarted(setup), firstInnings);

export function latest(match: MatchState) {
  const innings = match.innings.at(-1);
  if (!innings) throw new Error('no innings');
  return innings;
}

/** The next ball: a dot by whoever should bowl to whoever should face, unless told otherwise. */
export function nextBall(
  match: MatchState,
  changes: Partial<Delivery> = {},
): Draft<'delivery_recorded'> {
  const { batting, state } = latest(match);
  const { ends, batters } = state;
  const bowling = match.lineups[batting === 'home' ? 'away' : 'home'];
  const waiting = match.lineups[batting].filter(
    (id) =>
      id !== ends.striker && id !== ends.nonStriker && !batters.some(({ player }) => player === id),
  );
  // The last batter alone has nobody at the other end.
  const [batter = '', nonStriker = null] = [
    ends.striker ?? waiting.shift(),
    ends.nonStriker ?? waiting.shift(),
  ].filter((player) => player !== undefined);
  const bowler = [...bowling].reverse().find((id) => checkBowler(state, id) === null) ?? '';
  const dot = { batter, nonStriker, bowler, batterRuns: 0, extras: {}, dismissals: [] };
  return { type: 'delivery_recorded', payload: { delivery: { ...dot, ...changes } } };
}

type Ball = number | Partial<Delivery> | ((match: MatchState) => Partial<Delivery>);

/** Scores balls in turn. A number is runs off the bat. */
export function score(match: MatchState, ...balls: Ball[]): MatchState {
  return balls.reduce<MatchState>((current, ball) => {
    if (typeof ball === 'number') return record(current, nextBall(current, { batterRuns: ball }));
    return record(current, nextBall(current, typeof ball === 'function' ? ball(current) : ball));
  }, match);
}

export const dots = (count: number) => Array.from({ length: count }, () => 0);

/** The batter on strike is out. */
export const wicket =
  (kind: DismissalKind = 'bowled', fielders: string[] = []) =>
  (match: MatchState): Partial<Delivery> => {
    const { batter } = nextBall(match).payload.delivery;
    return { dismissals: [{ kind, playerOut: batter, fielders }] };
  };

export const wickets = (count: number) => Array.from({ length: count }, () => wicket());
