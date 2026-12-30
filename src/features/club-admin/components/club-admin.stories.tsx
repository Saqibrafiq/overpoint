import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { club, invite } from '../testing/club';
import { ClubContext } from './club-context';
import { ClubForm } from './club-form';
import { InvitationCard, InvitationOver } from './invitation-card';
import { Members } from './members';
import { MyClubs } from './my-clubs';
import { Players } from './players';
import { Teams } from './teams';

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
