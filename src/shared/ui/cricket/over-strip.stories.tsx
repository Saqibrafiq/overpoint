import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BallMarker, type BallMark, BallToCome } from './ball-marker';
import { OverStrip } from './over-strip';

const meta = { title: 'shared/ui/cricket/overs' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const marks: BallMark[] = [
  { kind: 'dot', label: '•' },
  { kind: 'runs', label: '1' },
  { kind: 'four', label: '4' },
  { kind: 'six', label: '6' },
  { kind: 'wicket', label: 'W' },
  { kind: 'extra', label: 'wd' },
  { kind: 'extra', label: '5nb' },
];

export const Markers: Story = {
  render: () => (
    <div className="flex flex-col gap-4 bg-surface p-4">
      {[false, true].map((isCurrent) => (
        <div key={String(isCurrent)} className="flex gap-4">
          {marks.map((mark) => (
            <BallMarker key={mark.label} mark={mark} isCurrent={isCurrent} />
          ))}
          <BallToCome />
        </div>
      ))}
    </div>
  ),
};

export const Overs: Story = {
  render: () => (
    <div className="bg-surface p-4">
      <OverStrip title="Over 18" subtitle="Bates" summary="7 runs so far" isCurrent>
        {marks.slice(0, 3).map((mark, index) => (
          <li key={mark.label}>
            <BallMarker mark={mark} isCurrent={index === 2} />
          </li>
        ))}
        <li>
          <BallToCome />
        </li>
      </OverStrip>
      <OverStrip title="Over 17" subtitle="Ruiz" summary="12 runs · 1 wkt">
        {marks.map((mark) => (
          <li key={mark.label}>
            <BallMarker mark={mark} />
          </li>
        ))}
      </OverStrip>
    </div>
  ),
};
