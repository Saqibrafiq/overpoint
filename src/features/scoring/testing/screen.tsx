import { act, fireEvent, screen } from '@testing-library/react';
import { renderWithIntl } from '../../../../test/render';
import { Scoring } from '../components/scoring';
import { type Ball, createParts, scoringMatch } from './scoring-match';

/** What people do on the scoring screens, for tests. */
export const busy: Ball[] = ['1', '4', '0', '1', 'wd', '6', 'lbw'];
export const quiet: Ball[] = ['0', '1', '0', '1', '0', '0'];

export async function open(options: Parameters<typeof createParts>[0] = {}) {
  const opened = createParts(options);
  const { unmount } = renderWithIntl(<Scoring match={scoringMatch} parts={opened.parts} />);
  await screen.findByRole('heading', { level: 1 });
  return { ...opened, unmount };
}

type Name = string | RegExp;
export const button = (name: Name) => screen.getByRole('button', { name });

export async function click(...names: Name[]) {
  for (const name of names) {
    fireEvent.click(button(name));
    // The ball is saved first, and shown after that.
    await act(() => Promise.resolve());
  }
}

export const pick = (name: Name) => fireEvent.click(screen.getByRole('radio', { name }));
export const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
export const facing = () => screen.getByText('(facing)').closest('li');
