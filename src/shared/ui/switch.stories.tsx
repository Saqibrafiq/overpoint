import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Switch } from './switch';

const meta = {
  component: Switch,
  render: (args) => (
    <div className="flex items-center gap-3 text-sm font-medium">
      <Switch {...args} id="what-if" />
      <label htmlFor="what-if">What-if mode</label>
    </div>
  ),
} satisfies Meta<typeof Switch>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const On: Story = { args: { defaultChecked: true } };
