import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Card } from './card';
import { Skeleton } from './skeleton';

const meta = { component: Skeleton } satisfies Meta<typeof Skeleton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InCard: Story = {
  render: () => (
    <Card className="w-80">
      <Skeleton className="h-6 w-1/2" />
      <Skeleton className="h-3" />
      <Skeleton className="h-3 w-4/5" />
    </Card>
  ),
};
