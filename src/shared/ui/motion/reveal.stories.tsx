import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Card } from '../card';
import { Reveal } from './reveal';

const meta = {
  component: Reveal,
  args: { children: <Card>Every match, explained.</Card> },
} satisfies Meta<typeof Reveal>;
export default meta;
type Story = StoryObj<typeof meta>;

export const FadeUp: Story = {};
export const Fade: Story = { args: { preset: 'fade' } };
