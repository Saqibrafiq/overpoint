import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Badge } from './badge';
import { Card, CardHeader, CardTitle } from './card';

const meta = { component: Card } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Turning points</CardTitle>
        <Badge>Real match</Badge>
      </CardHeader>
      <p className="text-sm text-fg-muted">
        Ranked by how far each ball moved the win probability.
      </p>
    </Card>
  ),
};
