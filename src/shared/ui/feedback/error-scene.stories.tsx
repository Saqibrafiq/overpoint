import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { messages } from '@/shared/i18n/messages';
import { Button } from '../button';
import { ErrorReference } from './error-reference';
import { ErrorScene } from './error-scene';

const { pages } = messages.en.errors;

const meta = {
  component: ErrorScene,
  parameters: { layout: 'fullscreen' },
  args: { scene: 'not-found', ...pages.notFound, actions: <Button size="lg">Go to home</Button> },
} satisfies Meta<typeof ErrorScene>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NotFound: Story = {};
export const Broken: Story = {
  args: {
    scene: 'broken',
    ...pages.broken,
    actions: <Button size="lg">Try again</Button>,
    reference: <ErrorReference reference="7f3c-91ab" />,
  },
};
export const Offline: Story = {
  args: { scene: 'offline', ...pages.offline, actions: <Button size="lg">Try again</Button> },
};
