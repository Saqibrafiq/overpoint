import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Badge } from '../badge';
import { ScoreCell } from './score-cell';
import { Stat } from './stat';

const meta = { title: 'shared/ui/cricket/scoreboard' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Scores: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <ScoreCell team="New Zealand" side="a" score="241/8" detail="50.0 ov · RR 4.82" />
      <ScoreCell
        team="England"
        side="b"
        score="203/5"
        detail="44.5 ov · RR 4.53"
        isActive
        badge={<Badge tone="team-b">Batting</Badge>}
      />
      <ScoreCell team="Royal Challengers Bengaluru" side="b" detail="Yet to bat" />
    </div>
  ),
};

export const Stats: Story = {
  render: () => (
    <dl className="flex gap-8">
      <Stat label="Need" value="27" detail="from 15 balls" />
      <Stat label="Req. rate" value="10.80" detail="per over" />
      <Stat label="Target" value="178" />
    </dl>
  ),
};
