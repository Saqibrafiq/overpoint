import { bringInBatter, openInnings, removeBatter } from '../innings/crease';
import { addPenaltyRuns, applyDelivery, startInnings } from '../innings/innings';
import type { InningsState } from '../innings/state';
import { toInningsRules } from '../match/club-rules';
import { targetFor } from '../match/match';
import { andThen, err, ok, type Result } from '../result';
import { checkClubDelivery } from '../validate/club-delivery';
import type { EventPayloads, Side } from './events';
import type { MatchState } from './state';
import { currentInnings, opponent, type Outcome, play, type PlayError, teamsFor } from './update';

const bringIn = (state: InningsState, batter: string | undefined) =>
  batter === undefined ? ok(state) : bringInBatter(state, batter);

/** The team that won the toss chose; after that the teams take turns. */
function battingNext({ toss, innings }: MatchState): Side {
  const first = toss.decision === 'bat' ? toss.winner : opponent(toss.winner);
  return innings.length === 0 ? first : opponent(first);
}

export function startNextInnings(
  match: MatchState,
  { batting, ...openers }: EventPayloads['innings_started'],
): Outcome {
  if (currentInnings(match)) return err('innings-in-progress');
  if (batting !== battingNext(match)) return err('wrong-team-batting');
  const teams = teamsFor(match, batting);
  const hasOpeners = [openers.striker, openers.nonStriker].every((id) =>
    teams.batting.includes(id),
  );
  if (!hasOpeners || !teams.bowling.includes(openers.bowler)) return err('player-not-in-team');

  const [first] = match.innings;
  const target = first ? targetFor(first.state, match.revisedTarget ?? undefined) : null;
  const rules = toInningsRules(match.rules, teams.batting.length);
  const opened = openInnings(startInnings(rules, target), openers);
  if (!opened.ok) return opened;
  const state = addPenaltyRuns(opened.value, match.penaltiesBefore[batting]);
  return ok({ ...match, innings: [...match.innings, { batting, state, balls: [] }] });
}

export function recordDelivery(
  match: MatchState,
  { delivery, shot, incomingBatter }: EventPayloads['delivery_recorded'],
  eventId: string,
): Outcome {
  const played = play(match, ({ batting, state }) => {
    const teams = teamsFor(match, batting);
    if (incomingBatter !== undefined && !teams.batting.includes(incomingBatter)) {
      return err('player-not-in-team');
    }
    return andThen(applyDelivery(state, delivery), (next): Result<InningsState, PlayError> => {
      const problem = checkClubDelivery(delivery, { state, teams });
      return problem ? err(problem) : bringIn(next, incomingBatter);
    });
  });
  if (!played.ok) return played;

  const ball = { eventId, delivery, ...(shot && { shot }) };
  const innings = played.value.innings.map((entry, index, { length }) =>
    index === length - 1 ? { ...entry, balls: [...entry.balls, ball] } : entry,
  );
  return ok({ ...played.value, innings });
}

export function retireBatter(
  match: MatchState,
  { batter, kind, incomingBatter }: EventPayloads['batter_retired'],
): Outcome {
  return play(match, ({ batting, state }) => {
    const players = [batter, incomingBatter ?? batter];
    if (!players.every((id) => match.lineups[batting].includes(id))) {
      return err('player-not-in-team');
    }
    return andThen(removeBatter(state, batter, kind), (next) => bringIn(next, incomingBatter));
  });
}
