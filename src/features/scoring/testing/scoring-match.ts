import { clubRulePresets } from '@/domain/match/club-rules';
import type { MatchState } from '@/domain/events/state';
import {
  type BallKind,
  createBall,
  createWicket,
  creaseOf,
  type WicketKind,
} from '../domain/balls';
import { type EventDraft, preview, waitingBatters } from '../domain/match-view';
import { createUlid } from '../domain/ulid';
import type { ScoringParts } from '../hooks/use-scoring';
import type { ScoringMatch } from '../server/read-match';
import { createFakeServer } from './fake-server';
import { createMemoryLog } from './memory-log';

const squads = {
  home: 'A. Novak,B. Costa,C. Lind,D. Moreau,E. Silva,F. Okoye,G. Varga,H. Brandt,I. Rowe,J. Kim,K. Adeyemi',
  away: 'L. Weber,M. Rossi,N. Haas,O. Keane,P. Duarte,Q. Berg,R. Santos,S. Wolff,T. Marek,U. Jansen,V. Petrov',
};
const idOf = (name: string) => name.charAt(0).toLowerCase();
const home = squads.home.split(',');
const away = squads.away.split(',');

/** Six overs a side. Two full teams with made-up names. The home team, a to k, bats first against l to v. */
export const scoringMatch: ScoringMatch = {
  id: 'match',
  clubId: 'club',
  competition: 'League match',
  rules: { ...clubRulePresets.t20, oversPerInnings: 6, maxOversPerBowler: 3 },
  toss: { winner: 'home', decision: 'bat' },
  teams: { home: 'Harbourside Kestrels', away: 'Northgate Foxes' },
  lineups: { home: home.map(idOf), away: away.map(idOf) },
  players: Object.fromEntries(
    [...home, ...away].map((name, index) => [
      idOf(name),
      {
        name,
        side: index < home.length ? ('home' as const) : ('away' as const),
        position: (index % home.length) + 1,
      },
    ]),
  ),
};

/** Balls are written like in a scorebook: "4", "wd", "nb", "b", "lb", or a kind of wicket. */
export type Ball = `${number}` | 'wd' | 'nb' | 'b' | 'lb' | WicketKind;
const extras: Partial<Record<Ball, BallKind>> = {
  wd: 'wide',
  nb: 'noBall',
  b: 'bye',
  lb: 'legBye',
};

function toDraft(match: MatchState, ball: Ball, bowler: string): EventDraft {
  const innings = match.innings.at(-1);
  if (!innings) throw new Error('No innings yet');
  const crease = creaseOf(innings.state, bowler);
  const kind = extras[ball];
  if (kind || !Number.isNaN(Number(ball))) {
    const runs = kind === 'bye' || kind === 'legBye' ? 1 : kind ? 0 : Number(ball);
    const delivery = createBall(crease, { kind: kind ?? 'normal', runs }, match.rules);
    return { type: 'delivery_recorded', payload: { delivery } };
  }
  const how = ball as WicketKind;
  const wicket = { how, kind: 'normal', runs: 0, playerOut: crease.batter, fielder: null } as const;
  const [incomingBatter] = waitingBatters(match);
  const delivery = createWicket(crease, wicket, match.rules);
  return {
    type: 'delivery_recorded',
    payload: { delivery, ...(incomingBatter && { incomingBatter }) },
  };
}

type Batting = 'home' | 'away';
const opening = {
  home: { striker: 'a', nonStriker: 'b', bowlers: ['l', 'm'] },
  away: { striker: 'l', nonStriker: 'm', bowlers: ['a', 'b'] },
};

/** A match with these overs. Two bowlers take turns. */
export function play(
  innings: readonly (readonly (readonly Ball[])[])[],
  rules = scoringMatch.rules,
) {
  const { lineups, toss } = scoringMatch;
  let match: MatchState | null = null;
  const add = (draft: EventDraft) => {
    const next = preview(match, draft, createUlid());
    if (!next.ok) throw new Error(next.error.reason);
    match = next.value;
    return next.value;
  };
  let state = add({ type: 'match_started', payload: { rules, lineups, toss } });
  innings.forEach((overs, index) => {
    const batting: Batting = index === 0 ? 'home' : 'away';
    const { bowlers, ...batters } = opening[batting];
    const [first = '', second = ''] = bowlers;
    state = add({ type: 'innings_started', payload: { batting, ...batters, bowler: first } });
    overs.forEach((balls, over) => {
      for (const ball of balls) state = add(toDraft(state, ball, over % 2 === 0 ? first : second));
    });
  });
  return state;
}

interface Options {
  match?: MatchState;
  fault?: Parameters<typeof createFakeServer>[0];
  /** Another phone scores this match. */
  isHeld?: boolean;
}

/** A phone and a server that already have a match. */
export function createParts({ match, fault, isHeld = false }: Options = {}) {
  const server = createFakeServer(fault);
  const events = (match?.events ?? []).map((event) => ({
    event: { ...event, version: 1 as const },
    recordedAt: '2026-06-06T14:32:00Z',
  }));
  server.events.push(...(events as typeof server.events));
  if (isHeld) {
    void server.takeLock('match', { deviceId: 'other', lastSequence: events.length });
  }
  const log = createMemoryLog();
  const parts: ScoringParts = {
    log,
    remote: server,
    readDeviceId: () => Promise.resolve('this'),
  };
  return { parts, server, log };
}
