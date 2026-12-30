import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TeamScore } from './team-score';

const meta = {
  component: TeamScore,
  args: {
    team: 'New Zealand',
    side: 'a',
    score: { runs: 241, wickets: 8, overs: '50' },
    noScore: 'Did not bat',
  },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TeamScore>;
export default meta;
type Story = StoryObj<typeof meta>;

export const BattedFirst: Story = {};
export const AllOut: Story = {
  args: { team: 'England', side: 'b', score: { runs: 241, wickets: 10, overs: '49.4' } },
};
export const Lost: Story = { args: { isDimmed: true } };
export const DidNotBat: Story = { args: { side: 'b', score: undefined } };
export const LongName: Story = { args: { team: 'Royal Challengers Bengaluru of the South' } };
