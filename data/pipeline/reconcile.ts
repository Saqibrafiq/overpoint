import type { InningsState } from '@/domain/innings/state';
import { decideMatch, type Contest, type MatchResult } from '@/domain/match/match';
import { err, ok, type Result } from '@/domain/result';
import { replayInnings } from '@/shared/match-data/replay-innings';
import type { InningsData, MatchFile } from '@/shared/match-data/schema';

/**
 * `replayed`: replaying every ball gives the recorded result.
 * `official`: the balls can't decide the match, because of an official decision or a rain rule
 * whose par score isn't recorded, and nothing in them contradicts the recorded result.
 */
type DecidedBy = 'replayed' | 'official';

export interface Reconciliation {
  decidedBy: DecidedBy;
  /** The final state of every innings. */
  innings: InningsState[];
}

interface PlayedInnings {
  data: InningsData;
  final: InningsState;
}

const teamName = (index: number | undefined) => (index === undefined ? null : String(index));

function describe(type: string, ...details: (string | number | null | undefined)[]) {
  return [type, ...details.map((detail) => detail ?? 'none')].join(' ');
}

function describeResult(result: MatchResult) {
  if (result.type === 'win') return describe('win', result.winner, result.by, result.margin);
  return result.type === 'tie' ? describe('tie', result.superOverWinner) : 'undecided';
}

function describeOutcome({ type, winner, by, margin }: MatchFile['outcome']) {
  if (type === 'win') return describe('win', teamName(winner), by, margin);
  return type === 'tie' ? describe('tie', teamName(winner)) : 'undecided';
}

function toContests(innings: readonly PlayedInnings[]) {
  const contests: Contest[] = [];
  for (let index = 0; index + 1 < innings.length; index += 2) {
    const [first, second] = innings.slice(index, index + 2).map(({ data, final }) => ({
      team: String(data.team),
      innings: final,
    }));
    if (first && second) contests.push({ first, second });
  }
  return contests;
}

/** When rain ends a chase, the score is compared with the par score at that moment. */
function decideByPar([first, second]: readonly PlayedInnings[]): MatchResult | null {
  if (!first || second?.data.par === undefined) return null;
  const lead = second.final.runs - second.data.par;
  if (lead === 0) return { type: 'tie', superOverWinner: null };
  const winner = String(lead > 0 ? second.data.team : first.data.team);
  return { type: 'win', winner, by: 'runs', margin: Math.abs(lead) };
}

function decide(innings: readonly PlayedInnings[]): MatchResult {
  const [match, ...superOvers] = toContests(innings);
  if (!match) return { type: 'undecided' };
  return decideByPar(innings) ?? decideMatch(match, superOvers);
}

function isOfficialDecision(result: MatchResult, { type, method, winner }: MatchFile['outcome']) {
  if (method === 'Awarded') return true;
  if (result.type === 'undecided') return type === 'win' && method !== undefined;
  // A bowl-out, or a tied super over that was decided on boundaries.
  return result.type === 'tie' && type === 'tie' && !result.superOverWinner && winner !== undefined;
}

function replayAll(match: MatchFile): Result<PlayedInnings[], string> {
  const played: PlayedInnings[] = [];
  for (const [index, data] of match.innings.entries()) {
    const replay = replayInnings(match, data);
    if (!replay.ok) {
      const { ball, error } = replay.error;
      return err(`innings ${String(index + 1)}, ball ${String(ball + 1)}: ${error}`);
    }
    const final = replay.value.at(-1);
    if (final) played.push({ data, final });
  }
  return ok(played);
}

/** Replays a match through the domain layer and compares it with the recorded result. */
export function reconcile(match: MatchFile): Result<Reconciliation, string> {
  const innings = replayAll(match);
  if (!innings.ok) return innings;

  const result = decide(innings.value);
  const [replayed, recorded] = [describeResult(result), describeOutcome(match.outcome)];
  const isReplayed = replayed === recorded;
  if (isReplayed || isOfficialDecision(result, match.outcome)) {
    const finals = innings.value.map(({ final }) => final);
    return ok({ decidedBy: isReplayed ? 'replayed' : 'official', innings: finals });
  }
  return err(`replayed "${replayed}", recorded "${recorded}"`);
}
