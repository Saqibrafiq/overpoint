import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const meta = { title: 'Foundations' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const fills = [
  ['canvas', 'bg-canvas'],
  ['surface', 'bg-surface'],
  ['raised', 'bg-raised'],
  ['subtle', 'bg-subtle'],
  ['hover', 'bg-hover'],
  ['primary', 'bg-primary'],
  ['accent-subtle', 'bg-accent-subtle'],
  ['ai-subtle', 'bg-ai-subtle'],
  ['team-a-subtle', 'bg-team-a-subtle'],
  ['team-b-subtle', 'bg-team-b-subtle'],
  ['danger-subtle', 'bg-danger-subtle'],
  ['success-subtle', 'bg-success-subtle'],
  ['line', 'bg-line'],
  ['line-strong', 'bg-line-strong'],
  ['chart-team-a', 'bg-chart-team-a'],
  ['chart-team-b', 'bg-chart-team-b'],
  ['chart-wicket', 'bg-chart-wicket'],
  ['chart-scenario', 'bg-chart-scenario'],
  ['chart-grid', 'bg-chart-grid'],
  ['chart-ai', 'bg-chart-ai'],
] as const;

export const Colours: Story = {
  render: () => (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-5">
      {fills.map(([name, fill]) => (
        <li key={name} className="flex w-32 flex-col gap-2 text-xs">
          <span className={`h-14 rounded-sm border ${fill}`} />
          {name}
        </li>
      ))}
    </ul>
  ),
};

const text = 'Every match, explained.';

export const Type: Story = {
  render: () => (
    <div className="flex flex-col gap-4 p-4">
      <p className="text-overline">{text}</p>
      <p className="font-display text-display font-semibold">{text}</p>
      <p className="font-display text-h1 font-semibold">{text}</p>
      <p className="font-display text-h2 font-semibold">{text}</p>
      <p className="font-display text-h3 font-semibold">{text}</p>
      <p className="font-display text-h4 font-semibold">{text}</p>
      <p className="text-lg">{text}</p>
      <p className="text-base">{text}</p>
      <p className="text-sm">{text}</p>
      <p className="text-xs">{text}</p>
      <p className="font-mono text-score font-semibold">151/5 17.3 59%</p>
      <p className="font-mono text-mono-lg">151/5 17.3 59%</p>
      <p className="font-mono text-mono-sm">151/5 17.3 59%</p>
    </div>
  ),
};

export const RadiusAndElevation: Story = {
  render: () => (
    <div className="flex flex-wrap gap-6 p-6 text-xs">
      <div className="size-28 rounded-xs border bg-raised p-3">xs 6</div>
      <div className="size-28 rounded-sm border bg-raised p-3">sm 10</div>
      <div className="size-28 rounded-md border bg-raised p-3">md 16</div>
      <div className="size-28 rounded-lg border bg-raised p-5">lg 24</div>
      <div className="size-28 rounded-md bg-raised p-3 shadow-low">low</div>
      <div className="size-28 rounded-md bg-raised p-3 shadow-raised">raised</div>
      <div className="size-28 rounded-md bg-raised p-3 shadow-glow">glow</div>
    </div>
  ),
};
