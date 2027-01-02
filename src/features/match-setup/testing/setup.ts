import { clubRulePresets } from '@/domain/match/club-rules';
import type { SetupContextValue } from '../components/setup-context';
import type { Draft } from '../domain/draft';
import type { MatchSummary } from '../server/read-matches';

const player = { battingHand: null, bowlingStyle: null, archivedAt: null };
const names = [
  'A. Novak',
  'J. Mendes',
  'K. Osei',
  'S. Halloran',
  'P. Dsouza',
  'L. Whitcombe',
  'R. Castellan',
  'N. Farrow',
  'C. Ruiz',
  'T. Bates',
  'E. Lindgren',
  'G. Varga',
];

const match: MatchSummary = {
  id: 'ravens',
  teamId: '00000000-0000-4000-8000-000000000001',
  opponentName: 'Lakeside Ravens',
  startsAt: '2027-05-29T14:00:00Z',
  ground: 'Harbour Oval',
  competition: 'Coastal T20 League',
  visibility: 'public',
  status: 'scheduled',
  oversPerInnings: 20,
  playersPerSide: 11,
  homePlayers: 4,
  hasToss: false,
};

export const matches: MatchSummary[] = [
  match,
  {
    ...match,
    id: 'hawks',
    opponentName: 'Westcliff Hawks',
    startsAt: '2027-05-22T13:00:00Z',
    ground: 'Clifftop Park',
    oversPerInnings: 40,
    homePlayers: 11,
    hasToss: false,
  },
  {
    ...match,
    id: 'foxes',
    opponentName: 'Northgate Foxes',
    startsAt: '2027-05-15T14:00:00Z',
    ground: null,
    status: 'live',
  },
  { ...match, id: 'comets', opponentName: 'Ashford Comets', status: 'completed' },
  { ...match, id: 'strikers', opponentName: 'Valley Strikers', status: 'abandoned' },
];

/** A small club that sets up a match, for stories and tests. */
export const setup: SetupContextValue = {
  matchId: 'match',
  matches,
  club: {
    id: 'club',
    name: 'Harbourside Kestrels',
    grounds: ['Harbour Oval'],
    defaultVisibility: 'public',
    teams: [
      { id: match.teamId, name: '1st XI', archivedAt: null },
      { id: '00000000-0000-4000-8000-000000000002', name: '2nd XI', archivedAt: null },
    ],
    players: names.map((displayName, index) => ({
      ...player,
      id: `player-${(index + 1).toString()}`,
      displayName,
      battingHand: index % 3 === 0 ? 'left' : 'right',
      bowlingStyle: index > 6 ? 'Right-arm medium' : null,
    })),
  },
  actions: {
    saveMatch: () => Promise.resolve({ ok: true, data: 'match' }),
    saveToss: () => Promise.resolve({ ok: true, data: undefined }),
  },
};

export const draft: Draft = {
  details: {
    teamId: match.teamId,
    opponentName: 'Northgate Foxes',
    date: '2027-05-15',
    time: '14:00',
    ground: 'Harbour Oval',
    competition: 'Coastal T20 League',
    visibility: 'public',
  },
  rules: clubRulePresets.t20,
  home: setup.club.players.slice(0, 11).map(({ id }) => id),
  away: ['H. Brandt', 'O. Keane', 'M. Sato'],
};
