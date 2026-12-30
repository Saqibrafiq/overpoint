import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { Segmented } from './segmented';

const options = [
  { value: 'newest', label: 'Newest' },
  { value: 'closest', label: 'Closest finish' },
];

function Example() {
  const [value, setValue] = useState('newest');
  return <Segmented label="Sort by" value={value} options={options} onValueChange={setValue} />;
}

const meta = { component: Example } satisfies Meta<typeof Example>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
