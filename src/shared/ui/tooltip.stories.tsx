import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from './button';
import { Tooltip } from './tooltip';

const meta = {
  component: Tooltip,
  args: {
    content: 'How often a team in this situation went on to win',
    children: <Button variant="secondary">Win probability</Button>,
  },
} satisfies Meta<typeof Tooltip>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
