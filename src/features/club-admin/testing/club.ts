import type { ActionResult } from '@/shared/lib/action-result';
import type { ClubContextValue } from '../components/club-context';

const succeed = () => Promise.resolve<ActionResult>({ ok: true, data: undefined });
const token = 'a'.repeat(43);
export const invite = () => Promise.resolve<ActionResult<string>>({ ok: true, data: token });

const me = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';
const player = {
  battingHand: null,
  bowlingStyle: null,
  userId: null,
  shirtNumber: null,
  publicNameConsent: false,
  archivedAt: null,
};

/** A small club, for stories and tests. Its actions do nothing. */
export const club: ClubContextValue = {
  userId: me,
  isAdmin: true,
  club: {
    id: 'club',
    name: 'Riverside Cricket Club',
    shortName: 'RCC',
    grounds: ['Riverside Park'],
    defaultLanguage: 'en',
    defaultVisibility: 'members',
    teams: [
      { id: 'first', name: '1st XI', archivedAt: null },
      { id: 'second', name: '2nd XI', archivedAt: null },
      { id: 'old', name: 'Sunday XI', archivedAt: '2026-01-01T00:00:00Z' },
    ],
    players: [
      {
        ...player,
        id: 'priya',
        displayName: 'Priya Sharma',
        initials: 'PS',
        shirtNumber: 7,
        battingHand: 'left',
        bowlingStyle: 'Right-arm off spin',
        userId: me,
        publicNameConsent: true,
      },
      { ...player, id: 'tom', displayName: 'Tom Becker', initials: 'TB', battingHand: 'right' },
    ],
  },
  members: [
    { userId: me, email: 'priya@example.com', role: 'admin', joinedAt: '2026-01-01T00:00:00Z' },
    { userId: other, email: 'sam@example.com', role: 'scorer', joinedAt: '2026-01-01T00:00:00Z' },
  ],
  invitations: [
    {
      id: 'open',
      email: 'alex@example.com',
      role: 'member',
      expiresAt: '2026-06-08T12:00:00Z',
      isExpired: false,
    },
    {
      id: 'late',
      email: 'kim@example.com',
      role: 'scorer',
      expiresAt: '2026-05-01T12:00:00Z',
      isExpired: true,
    },
  ],
  actions: {
    saveClub: succeed,
    saveTeam: succeed,
    savePlayer: succeed,
    archive: succeed,
    saveNameConsent: succeed,
    saveRole: succeed,
    removeMember: succeed,
    invite,
    revokeInvitation: succeed,
  },
};
