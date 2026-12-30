import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { Step } from '../domain/steps';
import { draft, matches, setup } from '../testing/setup';
import { MatchesList } from './matches-list';
import { SetupSteps } from './setup-steps';

const meta = {
  title: 'features/match-setup',
  parameters: { layout: 'padded', nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <main className="flex flex-col gap-8">
        <Story />
      </main>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const atStep = (step: Step, props: Partial<Parameters<typeof SetupSteps>[0]> = {}): Story => ({
  render: () => (
    <NuqsTestingAdapter searchParams={{ step }}>
      <SetupSteps {...setup} initialDraft={draft} toss={null} {...props} />
    </NuqsTestingAdapter>
  ),
});
const list = (props: Partial<Parameters<typeof MatchesList>[0]>): Story => ({
  render: () => (
    <NuqsTestingAdapter>
      <MatchesList club={setup.club} matches={matches} canEdit {...props} />
    </NuqsTestingAdapter>
  ),
});

export const Matches = list({});
export const MatchesForMembers = list({ canEdit: false });
export const NoMatches = list({ matches: [] });
export const Details = atStep('details', { matchId: null });
export const Rules = atStep('rules');
export const Players = atStep('players');
export const NobodyPicked = atStep('players', { initialDraft: { ...draft, home: [] } });
export const NoPlayers = atStep('players', {
  initialDraft: { ...draft, home: [] },
  club: { ...setup.club, players: [] },
});
export const OpponentsOnSmallScreens = atStep('opponents');
export const Toss = atStep('toss', { toss: { winner: 'home', decision: 'bowl' } });
export const TossLater = atStep('toss');
