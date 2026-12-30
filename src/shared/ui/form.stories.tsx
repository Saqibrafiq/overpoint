import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { CheckboxField } from './checkbox-field';
import { SelectField } from './select-field';
import { SubmitButton } from './submit-button';
import { TextAreaField, TextField } from './text-field';

const meta = { title: 'shared/ui/form' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const hands = [
  { value: '', label: 'Not known' },
  { value: 'right', label: 'Right' },
  { value: 'left', label: 'Left' },
];

export const Filled: Story = {
  render: () => (
    <form className="flex w-80 flex-col gap-4">
      <TextField label="Name" defaultValue="Priya Sharma" />
      <SelectField label="Batting hand" options={hands} defaultValue="left" />
      <TextAreaField label="Grounds" rows={3} defaultValue={'Main ground\nSchool field'} />
      <CheckboxField label="This player is 18 or older" defaultChecked />
      <SubmitButton isPending={false}>Save</SubmitButton>
    </form>
  ),
};

export const WithErrors: Story = {
  render: () => (
    <form className="flex w-80 flex-col gap-4">
      <TextField label="Name" error="Enter a name." />
      <SelectField label="Batting hand" options={hands} error="Choose a hand." />
      <TextAreaField label="Grounds" rows={3} error="Use at most 80 characters." />
      <CheckboxField label="This player is 18 or older" error="Confirm the age." />
      <SubmitButton isPending>Saving…</SubmitButton>
    </form>
  ),
};
