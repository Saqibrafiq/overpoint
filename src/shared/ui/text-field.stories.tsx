import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TextField } from './text-field';

const meta = {
  component: TextField,
  args: { label: 'Email', type: 'email', placeholder: 'you@example.com' },
} satisfies Meta<typeof TextField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Filled: Story = { args: { defaultValue: 'sam@example.com' } };
export const WithError: Story = {
  args: { defaultValue: 'sam@', error: 'Enter an email address like name@example.com.' },
};
export const Disabled: Story = { args: { disabled: true } };
