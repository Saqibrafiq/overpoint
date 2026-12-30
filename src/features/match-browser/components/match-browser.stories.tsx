import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { summary } from '../testing/summaries';
import { Hero } from './hero';
import { ListError } from './list-error';
import { ListSkeleton } from './list-skeleton';
import { MatchCard } from './match-card';
import { MatchHeader } from './match-header';
import { MatchList } from './match-list';

const meta = {
  title: 'features/match-browser',
  parameters: { layout: 'padded', nextjs: { appDirectory: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const matches = [
  summary({ id: '1' }),
  summary({
    id: '2',
    gender: 'female',
    outcome: { type: 'tie', winner: 0, tiebreak: 'super-over' },
  }),
  summary({ id: '3', format: 'ODI', outcome: { type: 'no-result' }, scores: [] }),
];
const list = { matches, total: 60, suggestion: null, seasons: ['2024', '2023/24'], pages: 1 };

export const HomeHero: Story = { render: () => <Hero /> };
export const FeaturedCard: Story = {
  render: () => (
    <div className="max-w-sm">
      <MatchCard match={summary({ gender: 'female' })} tag="collapse" />
    </div>
  ),
};
export const Header: Story = { render: () => <MatchHeader match={summary()} /> };
export const List: Story = {
  render: () => (
    <NuqsTestingAdapter searchParams="?format=T20">
      <div className="flex flex-col gap-5">
        <MatchList {...list} />
      </div>
    </NuqsTestingAdapter>
  ),
};
export const NoResults: Story = {
  render: () => (
    <NuqsTestingAdapter searchParams="?q=pakistn">
      <div className="flex flex-col gap-5">
        <MatchList {...list} matches={[]} total={0} suggestion="Pakistan" />
      </div>
    </NuqsTestingAdapter>
  ),
};
export const Failed: Story = { render: () => <ListError reference="8d52-6cbc" /> };
export const Loading: Story = { render: () => <ListSkeleton /> };
