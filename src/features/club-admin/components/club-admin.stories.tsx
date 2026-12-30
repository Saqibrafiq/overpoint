import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { ActionResult } from '@/shared/lib/action-result';
import type { ClubContextValue } from './club-context';
import { ClubContext } from './club-context';
import { ClubForm } from './club-form';
import { InvitationCard, InvitationOver } from './invitation-card';
import { Members } from './members';
import { MyClubs } from './my-clubs';
import { Players } from './players';
import { Teams } from './teams';

const succeed = () => Promise.resolve<ActionResult>({ ok: true, data: undefined });
const token = 'a'.repeat(43);
const invite = () => Promise.resolve<ActionResult<string>>({ ok: true, data: token });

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

const club: ClubContextValue = {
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

const meta = {
  title: 'features/club-admin',
  parameters: { layout: 'padded', nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <ClubContext value={club}>
        <Story />
      </ClubContext>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const PlayersForAdmins: Story = { render: () => <Players /> };
export const PlayersForMembers: Story = {
  render: () => (
    <ClubContext value={{ ...club, isAdmin: false }}>
      <Players />
    </ClubContext>
  ),
};
export const TeamsForAdmins: Story = { render: () => <Teams /> };
export const EmptyClub: Story = {
  render: () => (
    <ClubContext value={{ ...club, club: { ...club.club, teams: [], players: [] } }}>
      <div className="flex flex-col gap-4">
        <Players />
        <Teams />
      </div>
    </ClubContext>
  ),
};
export const MembersAndInvitations: Story = { render: () => <Members /> };
export const Settings: Story = { render: () => <ClubForm /> };

const offer = { clubName: 'Riverside Cricket Club', role: 'scorer', isSignedIn: true } as const;
export const Invitation: Story = {
  render: () => (
    <InvitationCard offer={{ ...offer, isForMe: true }} accept={invite} returnPath="/en" />
  ),
};
export const InvitationForSomeoneElse: Story = {
  render: () => (
    <InvitationCard offer={{ ...offer, isForMe: false }} accept={invite} returnPath="/en" />
  ),
};
export const InvitationExpired: Story = { render: () => <InvitationOver /> };
export const ClubsOnTheAccountPage: Story = {
  render: () => <MyClubs clubs={[{ role: 'admin', club: { id: 'club', name: club.club.name } }]} />,
};
export const WithoutClubs: Story = { render: () => <MyClubs clubs={[]} /> };
