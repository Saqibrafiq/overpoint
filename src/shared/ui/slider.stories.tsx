import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { Slider } from './slider';

function Example({ initial }: { initial: number }) {
  const [value, setValue] = useState(initial);
  return (
    <div className="w-72">
      <Slider
        label="Position"
        value={value}
        max={120}
        valueText={`Ball ${String(value)}`}
        onValueChange={setValue}
      />
    </div>
  );
}

const meta = { component: Example } satisfies Meta<typeof Example>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Start: Story = { args: { initial: 0 } };
export const Middle: Story = { args: { initial: 70 } };
