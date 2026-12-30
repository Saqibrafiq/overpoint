import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Kbd } from './kbd';

const meta = { component: Kbd, args: { children: 'J' } } satisfies Meta<typeof Kbd>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Letter: Story = {};
export const Word: Story = { args: { children: 'Space' } };
