import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { ChoiceButton, ChoiceCard } from './choice-card';
import { StepperRow, SwitchRow } from './setting-row';

const meta = { title: 'shared/ui/choices' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Cards: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-3">
      <ChoiceCard
        type="radio"
        name="who"
        title="Everyone"
        description="With the link"
        defaultChecked
      />
      <ChoiceCard type="radio" name="who" title="Members" description="In your club only" />
      <ChoiceCard type="checkbox" title="G. Varga" description="Team is full" disabled />
    </div>
  ),
};

export const Buttons: Story = {
  render: () => (
    <div className="flex w-80 gap-2">
      <ChoiceButton type="radio" name="preset" defaultChecked>
        T20
      </ChoiceButton>
      <ChoiceButton type="radio" name="preset">
        40 overs
      </ChoiceButton>
    </div>
  ),
};

function Settings() {
  const [overs, setOvers] = useState(20);
  return (
    <div className="flex w-80 flex-col gap-6">
      <StepperRow
        label="Overs per side"
        hint={`Each team bats for ${overs.toString()}`}
        value={overs}
        min={5}
        max={20}
        onValueChange={setOvers}
      />
      <SwitchRow label="Free hit" hint="After every no-ball" defaultChecked />
    </div>
  );
}
export const SettingRows: Story = { render: () => <Settings /> };
