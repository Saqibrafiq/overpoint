import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Chip } from './chip';

const meta = { component: Chip, args: { children: 'T20' } } satisfies Meta<typeof Chip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
export const Disabled: Story = { args: { disabled: true } };
