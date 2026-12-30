import { compact } from './compact';
import type { SourceDelivery, SourceInnings, SourceMatch } from './schemas';
import type { BallData, InningsData } from '@/shared/match-data/schema';

type PositionOf = (player: string) => number;

interface InningsSource {
  match: SourceMatch;
  innings: SourceInnings;
  index: number;
}

function convertExtras({ extras }: SourceDelivery) {
  if (!extras) return undefined;
  const { wides, noballs: noBalls, byes, legbyes: legByes, penalty } = extras;
  return compact({ wides, noBalls, byes, legByes, penalty });
}

function convertDismissals({ wickets }: SourceDelivery, positionOf: PositionOf) {
  return wickets?.map(({ kind, player_out: playerOut, fielders = [] }) => {
    const known = fielders.flatMap(({ name }) => (name ? [positionOf(name)] : []));
    return { kind, out: positionOf(playerOut), ...(known.length > 0 && { fielders: known }) };
  });
}

function convertBall(delivery: SourceDelivery, positionOf: PositionOf): BallData {
  const batter = positionOf(delivery.batter);
  const nonStriker = positionOf(delivery.non_striker);
  const bowler = positionOf(delivery.bowler);
  const details = compact({
    extras: convertExtras(delivery),
    dismissals: convertDismissals(delivery, positionOf),
    nonBoundary: delivery.runs.non_boundary ? (true as const) : undefined,
  });
  const hasDetails = Object.keys(details).length > 0;
  return [
    batter,
    nonStriker,
    bowler,
    delivery.runs.batter,
    ...(hasDetails ? [details] : []),
  ] as BallData;
}

function totalRuns({ overs, penalty_runs: penalty }: SourceInnings) {
  const balls = overs.flatMap(({ deliveries }) => deliveries);
  const offBalls = balls.reduce((sum, { runs }) => sum + runs.total, 0);
  return offBalls + (penalty?.pre ?? 0) + (penalty?.post ?? 0);
}

/**
 * Whether rain ended this chase. The source then gives the overs that were faced and the score
 * the team had to beat at that moment, instead of the target it was chasing.
 */
function isStoppedChase({ info }: SourceMatch, { team, target }: SourceInnings) {
  if (!target || !info.outcome.method) return false;
  const wonByRuns = info.outcome.winner === team && info.outcome.by?.runs !== undefined;
  return wonByRuns || !Number.isInteger(target.overs ?? 0);
}

function stoppedChaseDetails(runs: number, fullTarget: number, listed = fullTarget) {
  return {
    // A team that is past the first innings and still batting had its target raised by rain. The
    // new target isn't recorded.
    target: runs < fullTarget ? fullTarget : undefined,
    // A stopped chase that lists the full target has no recorded par score.
    par: listed === fullTarget ? undefined : listed - 1,
  };
}

function chaseDetails(match: SourceMatch, innings: SourceInnings, first: SourceInnings) {
  const listed = innings.target?.runs;
  const fullTarget = totalRuns(first) + 1;
  if (isStoppedChase(match, innings)) {
    return stoppedChaseDetails(totalRuns(innings), fullTarget, listed);
  }
  // Only rain can move the target away from the first innings' total.
  return { target: match.info.outcome.method ? (listed ?? fullTarget) : fullTarget };
}

function wasBowledOut({ overs }: SourceInnings) {
  const dismissals = overs.flatMap(({ deliveries }) => deliveries.flatMap((d) => d.wickets ?? []));
  return dismissals.length >= 10;
}

function firstInningsOvers(match: SourceMatch, first: SourceInnings, chase?: SourceInnings) {
  const played = first.overs.length;
  const isShortened = chase && (isStoppedChase(match, chase) || chase.target?.overs === played);
  // A side that was bowled out may have had more overs left. Otherwise it used all it had.
  return isShortened && !wasBowledOut(first) ? played : match.info.overs;
}

function scheduledOvers({ match, innings, index }: InningsSource) {
  const [first, chase] = match.innings;
  if (!first || innings.super_over) return 1;
  if (index === 0) return firstInningsOvers(match, first, chase);
  if (isStoppedChase(match, innings)) return firstInningsOvers(match, first, innings);
  return innings.target?.overs ?? match.info.overs;
}

export function convertInnings(
  { match, innings, index }: InningsSource,
  positionOf: PositionOf,
): InningsData {
  // Super overs come in pairs as well.
  const previous = index % 2 === 1 ? match.innings[index - 1] : undefined;
  return compact({
    team: match.info.teams.indexOf(innings.team) as 0 | 1,
    superOver: innings.super_over ? (true as const) : undefined,
    maxOvers: scheduledOvers({ match, innings, index }),
    ...(previous && chaseDetails(match, innings, previous)),
    penaltyBefore: innings.penalty_runs?.pre,
    penaltyAfter: innings.penalty_runs?.post,
    miscountedOvers: innings.miscounted_overs,
    balls: innings.overs.flatMap(({ deliveries }) =>
      deliveries.map((delivery) => convertBall(delivery, positionOf)),
    ),
  });
}
