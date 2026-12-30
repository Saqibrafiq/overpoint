import { type ClubRules, clubRulePresets } from '@/domain/match/club-rules';
import type { MatchDetails } from '../schemas';

/** A match while it is being set up. The details are what the form holds. */
export interface Draft {
  details: MatchDetails;
  rules: ClubRules;
  /** The club's own players, in batting order. */
  home: readonly string[];
  /** The names of the opposition. Empty for players nobody knows yet. */
  away: readonly string[];
}

/** What a stored match and a draft have in common. */
interface StoredMatch {
  teamId: string;
  opponentName: string;
  startsAt: string;
  ground: string | null;
  competition: string | null;
  visibility: MatchDetails['visibility'];
  rules: ClubRules;
  home: readonly { playerId: string | null }[];
  away: readonly { opponentName: string | null }[];
}

export function emptyDraft(teamId: string, visibility: MatchDetails['visibility']): Draft {
  return {
    details: {
      teamId,
      opponentName: '',
      date: '',
      time: '',
      ground: '',
      competition: '',
      visibility,
    },
    rules: clubRulePresets.t20,
    home: [],
    away: [],
  };
}

const twoDigits = (value: number) => value.toString().padStart(2, '0');

/** Day and time on the clock of this device. */
function toLocal(moment: string) {
  const at = new Date(moment);
  return {
    date: [
      at.getFullYear().toString().padStart(4, '0'),
      twoDigits(at.getMonth() + 1),
      twoDigits(at.getDate()),
    ].join('-'),
    time: `${twoDigits(at.getHours())}:${twoDigits(at.getMinutes())}`,
  };
}

export function toDraft(match: StoredMatch): Draft {
  const { teamId, opponentName, startsAt, visibility } = match;
  return {
    details: {
      teamId,
      opponentName,
      ...toLocal(startsAt),
      ground: match.ground ?? '',
      competition: match.competition ?? '',
      visibility,
    },
    rules: match.rules,
    home: match.home.flatMap(({ playerId }) => playerId ?? []),
    away: match.away.map((player) => player.opponentName ?? ''),
  };
}

interface Available {
  teams: readonly { id: string }[];
  players: readonly { id: string }[];
}

/** A new match like an earlier one, against someone else on another day (FR-MS-06). */
export function copyDraft(match: StoredMatch, { teams, players }: Available): Draft {
  const { details, rules, home } = toDraft(match);
  const isAvailable = teams.some(({ id }) => id === details.teamId);
  return {
    details: {
      ...details,
      teamId: isAvailable ? details.teamId : (teams[0]?.id ?? ''),
      opponentName: '',
      date: '',
    },
    rules,
    home: home.filter((id) => players.some((player) => player.id === id)),
    away: [],
  };
}

/** What the server saves. There may be fewer players now than when they were picked. */
export function toMatch({ details, rules, home, away }: Draft) {
  const { date, time, ...info } = details;
  return {
    ...info,
    startsAt: new Date(`${date}T${time}`).toISOString(),
    rules,
    home: home.slice(0, rules.playersPerSide),
    away: Array.from({ length: rules.playersPerSide }, (_, index) => away[index] ?? ''),
  };
}
