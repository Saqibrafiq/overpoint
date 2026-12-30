import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Badge } from './badge';

const meta = { component: Badge, args: { children: 'T20' } } satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

const tones = ['neutral', 'accent', 'team-a', 'team-b', 'danger', 'ai', 'success'] as const;

export const Tones: Story = {
  render: (args) => (
    <div className="flex flex-wrap gap-4">
      {tones.map((tone) => (
        <Badge key={tone} {...args} tone={tone} />
      ))}
    </div>
  ),
};
