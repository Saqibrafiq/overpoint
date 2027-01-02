import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { AppError } from '@/shared/lib/errors';
import { type Ball, createParts, play, scoringMatch } from '../testing/scoring-match';
import { Scoring } from './scoring';

const meta = {
  title: 'features/scoring',
  parameters: { layout: 'padded', nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col gap-4">
        <Story />
      </main>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Preview(options: Parameters<typeof createParts>[0]) {
  const [{ parts }] = useState(() => createParts(options));
  return <Scoring match={scoringMatch} parts={parts} />;
}
const story = (options: Parameters<typeof createParts>[0] = {}): Story => ({
  render: () => <Preview {...options} />,
});

const quiet: Ball[] = ['0', '1', '0', '1', '0', '0'];
const busy: Ball[] = ['1', '4', '0', '1', 'wd', '6', 'lbw'];
const firstInnings = [busy, quiet, busy, quiet, busy, quiet];
const won: Ball[] = ['6', '6', '6', '6', '6', '6'];

export const StartOfInnings = story();
export const Pad = story({ match: play([[busy, quiet, ['1', '4', 'wd']]]) });
export const FreeHit = story({ match: play([[busy, quiet, ['1', 'nb']]]) });
export const Chase = story({ match: play([firstInnings, [busy, ['1', '4']]]) });
export const NextBowler = story({ match: play([[busy, quiet, busy]]) });
export const Break = story({ match: play([firstInnings]) });
export const Result = story({
  match: play([firstInnings, [won, ['6', '6']]]),
});
export const AnotherDevice = story({ match: play([[busy, ['1', '4']]]), isHeld: true });
export const CannotLoad: Story = {
  render: () => {
    const { parts } = createParts();
    const readMatch = () => Promise.reject(new AppError('forbidden', 'notAllowed'));
    return (
      <Scoring match={scoringMatch} parts={{ ...parts, remote: { ...parts.remote, readMatch } }} />
    );
  },
};
