import {
  type Delivery,
  extraRuns,
  isBowlerWicket,
  isDeparture,
  isNoBall,
  isWide,
} from '../delivery/delivery';
import type { InningsState } from '../innings/state';

interface Teams {
  batting: readonly string[];
  bowling: readonly string[];
}

export type ClubDeliveryError =
  | 'player-not-in-team'
  | 'not-at-the-crease'
  | 'impossible-extras'
  | 'impossible-dismissal'
  | 'fielder-missing'
  | 'runs-with-dismissal';

interface Context {
  state: InningsState;
  teams: Teams;
}

/** Fielders may be substitutes from outside the team, but never batters of this innings. */
function areInTeams(delivery: Delivery, { teams }: Context) {
  const { batter, nonStriker, bowler, dismissals } = delivery;
  const batters = [batter, nonStriker, ...dismissals.map(({ playerOut }) => playerOut)];
  const fielders = dismissals.flatMap((dismissal) => dismissal.fielders);
  return (
    batters.every((player) => player === null || teams.batting.includes(player)) &&
    teams.bowling.includes(bowler) &&
    !fielders.some((player) => teams.batting.includes(player))
  );
}

/** The scorer can swap the ends, but nobody leaves the crease without an event. */
function areAtCrease({ batter, nonStriker }: Delivery, { state }: Context) {
  return [state.ends.striker, state.ends.nonStriker].every(
    (player) => player === null || player === batter || player === nonStriker,
  );
}

function matchesClubExtras(delivery: Delivery, { state }: Context) {
  const { wideRuns = 1, noBallRuns = 1 } = state.rules;
  return (
    (!isWide(delivery) || extraRuns(delivery, 'wides') >= wideRuns) &&
    (!isNoBall(delivery) || extraRuns(delivery, 'noBalls') === noBallRuns)
  );
}

/** One wicket per ball. Batters who retire or are timed out have an event of their own. */
function hasPossibleDismissal({ batter, dismissals }: Delivery) {
  return (
    dismissals.length <= 1 &&
    dismissals.every(
      (dismissal) =>
        !isDeparture(dismissal.kind) &&
        (!isBowlerWicket(dismissal) || dismissal.playerOut === batter),
    )
  );
}

function hasFielder({ dismissals }: Delivery) {
  return dismissals.every(
    ({ kind, fielders }) => (kind !== 'caught' && kind !== 'stumped') || fielders.length > 0,
  );
}

/** Nothing can be run once the bowler has taken a wicket. */
function hasNoRunsWithWicket(delivery: Delivery, { state }: Context) {
  if (!delivery.dismissals.some(isBowlerWicket)) return true;
  const { wideRuns = 1 } = state.rules;
  const wides = extraRuns(delivery, 'wides');
  const ran = delivery.batterRuns + extraRuns(delivery, 'byes', 'legByes');
  return ran === 0 && wides <= wideRuns;
}

const checks: readonly [ClubDeliveryError, (delivery: Delivery, context: Context) => boolean][] = [
  ['player-not-in-team', areInTeams],
  ['not-at-the-crease', areAtCrease],
  ['impossible-extras', matchesClubExtras],
  ['impossible-dismissal', hasPossibleDismissal],
  ['fielder-missing', hasFielder],
  ['runs-with-dismissal', hasNoRunsWithWicket],
];

/** What a scorer can get wrong, beyond the Laws: recorded professional matches skip this. */
export function checkClubDelivery(delivery: Delivery, context: Context): ClubDeliveryError | null {
  return checks.find(([, isValid]) => !isValid(delivery, context))?.[0] ?? null;
}
