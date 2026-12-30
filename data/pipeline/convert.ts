import { replayInnings } from '@/shared/match-data/replay-innings';
import type { InningsData, MatchFile } from '@/shared/match-data/schema';
import { compact } from './compact';
import { convertInnings } from './convert-innings';
import type { SourceInnings, SourceMatch } from './schemas';

const playersPerTeam = 11;

/** Numbers players in order of appearance. */
function createPlayerList() {
  const positions = new Map<string, number>();
  const positionOf = (name: string) => {
    const position = positions.get(name) ?? positions.size;
    positions.set(name, position);
    return position;
  };
  return { positionOf, names: () => [...positions.keys()] };
}

function teamIndex({ info }: SourceMatch, team: string): 0 | 1 {
  if (team === info.teams[0]) return 0;
  if (team === info.teams[1]) return 1;
  throw new Error(`Unknown team: ${team}`);
}

function convertTie(match: SourceMatch) {
  const { eliminator, bowl_out: bowlOut } = match.info.outcome;
  if (eliminator) {
    return { winner: teamIndex(match, eliminator), tiebreak: 'super-over' as const };
  }
  return bowlOut ? { winner: teamIndex(match, bowlOut), tiebreak: 'bowl-out' as const } : {};
}

function convertWin(match: SourceMatch, winner: string) {
  const { runs, wickets } = match.info.outcome.by ?? {};
  const by = runs === undefined ? ('wickets' as const) : ('runs' as const);
  const margin = runs ?? wickets;
  return { winner: teamIndex(match, winner), ...(margin !== undefined && { by, margin }) };
}

function convertOutcome(match: SourceMatch): MatchFile['outcome'] {
  const { winner, result, method } = match.info.outcome;
  const shared = compact({ method });
  if (result === 'no result') return { type: 'no-result', ...shared };
  if (result === 'tie') return { type: 'tie', ...convertTie(match), ...shared };
  if (!winner) throw new Error('The match has no winner and no result');
  return { type: 'win', ...convertWin(match, winner), ...shared };
}

type Players = Pick<MatchFile, 'players' | 'ballsPerOver'>;

/** Records how an innings closed if its balls alone don't end it. */
function closeInnings(match: Players, innings: InningsData, source: SourceInnings): InningsData {
  const replay = replayInnings(match, innings);
  const state = replay.ok ? replay.value.at(-1) : undefined;
  if (!state || state.end) return innings;

  const retired = state.batters.filter(({ dismissal, player }) => {
    const isBatting = player === state.ends.striker || player === state.ends.nonStriker;
    const kind = dismissal?.kind;
    return !isBatting && (kind === 'retired hurt' || kind === 'retired not out');
  });
  const unavailable = state.wickets + source.absent_hurt.length + retired.length;
  return { ...innings, closed: unavailable >= playersPerTeam - 1 ? 'all-out' : 'ended-early' };
}

function describeMatch(id: string, match: SourceMatch) {
  const { info } = match;
  return compact({
    version: 1 as const,
    id,
    date: info.dates[0] ?? '',
    season: info.season,
    format: info.match_type,
    gender: info.gender,
    competition: info.event?.name,
    stage: info.event?.stage,
    venue: info.venue,
    city: info.city,
    teams: info.teams,
    toss: { winner: teamIndex(match, info.toss.winner), decision: info.toss.decision },
    playerOfMatch: info.player_of_match,
    ballsPerOver: info.balls_per_over,
    outcome: convertOutcome(match),
  });
}

/** Converts a Cricsheet match into Overpoint's compact format. */
export function convertMatch(id: string, source: SourceMatch): MatchFile {
  const list = createPlayerList();
  const open = source.innings.map((innings, index) => ({
    source: innings,
    converted: convertInnings({ match: source, innings, index }, list.positionOf),
  }));
  const match = { ...describeMatch(id, source), players: list.names() };
  const innings = open.map((item) => closeInnings(match, item.converted, item.source));
  return { ...match, innings };
}
