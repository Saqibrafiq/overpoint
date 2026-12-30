import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Play } from 'lucide-react';
import { Button } from './button';

const meta = { component: Button, args: { children: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

const variants = ['primary', 'secondary', 'ghost', 'danger'] as const;

export const Variants: Story = {
  render: (args) => (
    <div className="grid grid-cols-4 items-center gap-4">
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant} />
      ))}
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant} disabled />
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-4">
      <Button {...args} size="sm" />
      <Button {...args} size="md" />
      <Button {...args} size="lg" />
    </div>
  ),
};

export const WithIcon: Story = {
  args: {
    children: (
      <>
        <Play aria-hidden className="fill-current" />
        Replay this moment
      </>
    ),
  },
};

export const IconOnly: Story = {
  args: { children: <Play aria-hidden className="fill-current" />, 'aria-label': 'Play' },
  render: (args) => (
    <div className="flex items-center gap-4">
      {(['ghost', 'secondary', 'primary'] as const).flatMap((variant) => [
        <Button key={variant} {...args} variant={variant} size="icon" />,
        <Button key={`${variant}-lg`} {...args} variant={variant} size="icon-lg" />,
      ])}
    </div>
  ),
};
