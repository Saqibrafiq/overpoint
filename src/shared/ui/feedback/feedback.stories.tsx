import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from '../button';
import { Card, CardTitle } from '../card';
import { Toaster } from '../toaster';
import { EmptyState } from './empty-state';
import { ErrorReference } from './error-reference';
import { FieldError } from './field-error';
import { notify } from './notify';
import { SectionError } from './section-error';

const meta = { title: 'Feedback' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  render: () => (
    <Card className="w-80">
      <CardTitle>Turning points</CardTitle>
      <EmptyState
        title="No turning points yet"
        description="They appear when a ball clearly moves the win probability. Keep replaying."
        action={<Button variant="secondary">Jump to the end</Button>}
      />
    </Card>
  ),
};

export const SectionFailed: Story = {
  render: () => (
    <Card className="w-80">
      <CardTitle>Turning points</CardTitle>
      <SectionError
        title="Turning points didn’t load"
        description="The replay and the scorecard still work."
        reference="7f3c-91ab"
        onRetry={() => undefined}
      />
    </Card>
  ),
};

export const FieldProblem: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <label htmlFor="season">Season</label>
      <input
        id="season"
        aria-invalid
        aria-describedby="season-error"
        defaultValue="20226"
        className="h-10 rounded-sm border border-line-strong bg-subtle px-3 focus-ring"
      />
      <FieldError id="season-error" message="Enter a year with four digits." />
    </div>
  ),
};

export const Reference: Story = { render: () => <ErrorReference reference="7f3c-91ab" /> };

const show = {
  Success: () => {
    notify.success('Link copied', { description: 'It opens the match at 17.3.' });
  },
  Info: () => {
    notify.info('Report ready', { description: 'The full match report is written.' });
  },
  Error: () => {
    notify.error('What-if didn’t finish', { description: 'Your change is kept.' });
  },
  Offline: () => {
    notify.offline('You’re offline', { description: 'Matches you’ve opened still work.' });
  },
  Update: () => {
    notify.update('New version ready', { description: 'Reload when this match is done.' });
  },
};

export const Toasts: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {Object.entries(show).map(([name, onClick]) => (
        <Button key={name} variant="secondary" onClick={onClick}>
          {name}
        </Button>
      ))}
      <Toaster />
    </div>
  ),
};
