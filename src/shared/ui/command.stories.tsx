import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from './command';

const meta = {
  component: Command,
  render: (args) => (
    <Command {...args} label="Search matches" className="w-80">
      <CommandInput placeholder="Search teams, competitions, venues" />
      <CommandList>
        <CommandEmpty>No matches found</CommandEmpty>
        <CommandGroup heading="Teams">
          <CommandItem>Harbourside Kestrels</CommandItem>
          <CommandItem>Ridgeway Mariners</CommandItem>
          <CommandItem disabled>Valley Strikers</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
} satisfies Meta<typeof Command>;
export default meta;

export const Search: StoryObj<typeof meta> = {};
