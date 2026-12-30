import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from './button';
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from './menu';

const meta = {
  component: Menu,
  render: (args) => (
    <Menu {...args}>
      <MenuTrigger asChild>
        <Button variant="secondary">Open menu</Button>
      </MenuTrigger>
      <MenuContent>
        <MenuItem>Matches</MenuItem>
        <MenuSeparator />
        <MenuRadioGroup value="en" aria-label="Language">
          <MenuRadioItem value="en">English</MenuRadioItem>
          <MenuRadioItem value="de">Deutsch</MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  ),
} satisfies Meta<typeof Menu>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const Open: Story = { args: { defaultOpen: true, modal: false } };
