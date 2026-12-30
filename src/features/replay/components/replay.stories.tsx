import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { MatchFile } from '@/shared/match-data/schema';
import { matchFile, superOverMatch } from '../testing/match';
import { Replay } from './replay';
import { ReplaySkeleton } from './replay-skeleton';

function Example({ match, ball }: { match: MatchFile; ball: string }) {
  return (
    <NuqsTestingAdapter searchParams={{ ball }}>
      <div className="flex flex-col gap-6">
        <Replay match={match} />
      </div>
    </NuqsTestingAdapter>
  );
}

const meta = {
  title: 'features/replay',
  component: Example,
  parameters: { layout: 'padded', nextjs: { appDirectory: true } },
  args: { match: matchFile(), ball: '' },
} satisfies Meta<typeof Example>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Start: Story = {};
export const Chase: Story = { args: { ball: '2-1.1' } };
export const InningsBreak: Story = { args: { ball: '1-1.3' } };
export const Finished: Story = { args: { ball: '2-1.2' } };
export const SuperOver: Story = { args: { match: superOverMatch(), ball: '3-0.1' } };
export const Loading: Story = { render: () => <ReplaySkeleton /> };
