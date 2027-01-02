import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { renderWithIntl } from '../../../../test/render';
import { type Ball, createParts, play, scoringMatch } from '../testing/scoring-match';
import { Scoring } from './scoring';

const reportError = vi.hoisted(() => vi.fn());
vi.mock('@/shared/lib/report', () => ({ reportError }));

const busy: Ball[] = ['1', '4', '0', '1', 'wd', '6', 'lbw'];
const quiet: Ball[] = ['0', '1', '0', '1', '0', '0'];
const firstInnings = [busy, quiet, busy, quiet, busy, quiet];

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

async function open(options: Parameters<typeof createParts>[0] = {}, match = scoringMatch) {
  const opened = createParts(options);
  const { unmount } = renderWithIntl(<Scoring match={match} parts={opened.parts} />);
  await screen.findByRole('heading', { level: 1 });
  return { ...opened, unmount };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = async (name: string | RegExp) => {
  fireEvent.click(button(name));
  // The ball is saved first, and shown after that.
  await act(() => Promise.resolve());
};
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const facing = () => screen.getByText('(facing)').closest('li');

describe('the start of an innings', () => {
  it('needs two batters and a bowler, and then the pad opens', async () => {
    const { server } = await open();
    expect(screen.getByText('Harbourside Kestrels to bat')).toBeVisible();
    expect(button('Start innings')).toBeDisabled();

    fireEvent.click(button('Swap who faces first'));
    expect(screen.getByRole('checkbox', { name: /B\. Costa.*Faces the first ball/ })).toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: /A\. Novak/ }));
    expect(button('Swap who faces first')).toBeDisabled();
    const [showBatters] = screen.getAllByRole('button', { name: 'Show all 11 players' });
    if (showBatters) fireEvent.click(showBatters);
    fireEvent.click(screen.getByRole('checkbox', { name: /K\. Adeyemi/ }));
    expect(screen.getByRole('checkbox', { name: /A\. Novak/ })).toBeDisabled();
    pick(/L\. Weber/);
    await click('Start innings');

    expect(await screen.findByRole('group', { name: 'Record a ball' })).toBeVisible();
    expect(facing()).toHaveTextContent('B. Costa');
    await waitFor(() => {
      expect(server.events.map(({ event }) => event.type)).toEqual([
        'match_started',
        'innings_started',
      ]);
    });
  });
});

describe('the pad', () => {
  it('saves every ball with one tap, and takes the last one back', async () => {
    const { server } = await open({ match: play([[[]]]) });
    await click('1 run');
    expect(facing()).toHaveTextContent('B. Costa');
    await click('4 runs');
    expect(screen.getByText('5/0')).toBeVisible();
    await click('Undo 4 runs');
    expect(screen.getByText('1/0')).toBeVisible();
    await waitFor(() => {
      expect(server.events.at(-1)?.event.type).toBe('delivery_undone');
    });
    expect(screen.getByText('All saved')).toBeVisible();
  });

  it('lets the scorer swap the ends, also after a reload', async () => {
    const { parts, unmount } = await open({ match: play([[['0']]]) });
    expect(facing()).toHaveTextContent('A. Novak');
    await click('Swap ends');
    expect(facing()).toHaveTextContent('B. Costa');
    unmount();
    renderWithIntl(<Scoring match={scoringMatch} parts={parts} />);
    await screen.findByText('(facing)');
    expect(facing()).toHaveTextContent('B. Costa');
    await click('Swap ends');
    expect(facing()).toHaveTextContent('A. Novak');
  });

  it('says so when a ball could not be saved, and does not count it', async () => {
    const { parts } = createParts({ match: play([[['1']]]) });
    parts.log.add = () => Promise.reject(new AppError('unexpected', 'notSaved'));
    renderWithIntl(<Scoring match={scoringMatch} parts={parts} />);
    await screen.findByText('1/0');
    await click('4 runs');
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(screen.getByText('1/0')).toBeVisible();
    expect(reportError).toHaveBeenCalled();
  });

  it('keeps counting without a connection', async () => {
    let isOffline = false;
    await open({ match: play([[['1']]]), fault: () => (isOffline ? 'request-lost' : null) });
    await screen.findByText('All saved');
    isOffline = true;
    await click('4 runs');
    expect(await screen.findByText('1 waiting')).toBeVisible();
    expect(screen.getByText('5/0')).toBeVisible();
  });
});

describe('extras', () => {
  const openSheet = async () => {
    const opened = await open({ match: play([[['0']]]) });
    await click('Extras');
    return opened;
  };

  it('say what will happen before they are saved', async () => {
    await openSheet();
    const sheet = within(screen.getByRole('dialog'));
    expect(sheet.getByRole('status')).toHaveTextContent(
      '1 for the wide. The ball is bowled again. A. Novak faces next.',
    );
    pick('No-ball');
    pick('4');
    expect(sheet.getByRole('status')).toHaveTextContent('The next ball is a free hit.');
    pick('Byes');
    await click('Add 5 extras');
    expect(screen.getByText('5/0')).toBeVisible();
    expect(screen.getByText('Free hit')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('off the bat are runs, and byes change the ends', async () => {
    await openSheet();
    pick('No-ball');
    pick('4');
    expect(button('Add 5 runs')).toBeVisible();
    pick('Leg bye');
    expect(screen.getByRole('dialog')).toHaveTextContent('1 leg bye, not charged to the bowler.');
    await click('Add 1 extra');
    expect(facing()).toHaveTextContent('B. Costa');
  });
});

describe('a wicket', () => {
  it('asks only what it needs, and shows the score before saving', async () => {
    await open({ match: play([[['4']]]) });
    await click('Wicket');
    expect(button('Save wicket')).toBeDisabled();
    pick('Caught');
    expect(button('Save wicket · 4/1')).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Fielder'), { target: { value: 'm' } });
    fireEvent.change(screen.getByLabelText('Next batter'), { target: { value: 'd' } });
    await click('Save wicket · 4/1');
    expect(screen.getByText('4/1')).toBeVisible();
    expect(facing()).toHaveTextContent('D. Moreau');
    expect(button('Undo wicket')).toBeVisible();
  });

  it('by run out can be either batter, with runs, and the scorer says who faces', async () => {
    await open({ match: play([[['0']]]) });
    await click('Wicket');
    pick('Run out');
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Who is out?' })).getByRole('radio', {
        name: 'B. Costa',
      }),
    );
    pick('1');
    const faces = within(screen.getByRole('group', { name: 'Who faces next?' }));
    const other = faces.getAllByRole('radio').find((radio) => !(radio as HTMLInputElement).checked);
    if (other) fireEvent.click(other);
    const name = other?.closest('label')?.textContent ?? '';
    await click('Save wicket · 1/1');
    expect(facing()).toHaveTextContent(name);
  });

  it('is limited on a free hit, and can be left without saving', async () => {
    await open({ match: play([[['nb']]]) });
    await click('Wicket');
    expect(screen.getByRole('radio', { name: 'Bowled' })).toBeDisabled();
    pick('Other');
    expect(screen.getByRole('radio', { name: 'Obstructing' })).toBeChecked();
    await click('Back without a wicket');
    expect(screen.getByText('1/0')).toBeVisible();
  });
});

describe('between overs', () => {
  it('asks who bowls, and explains who cannot', async () => {
    await open({ match: play([[busy, quiet]]) });
    expect(screen.getByRole('heading', { name: 'End of over 2' })).toBeVisible();
    expect(screen.getByRole('radio', { name: /M\. Rossi/ })).toBeDisabled();
    expect(screen.getByText('Just bowled the last over')).toBeVisible();
    pick(/L\. Weber/);
    await click('Start over 3');
    expect(screen.getByText('L. Weber · bowling')).toBeVisible();
    await click('0 runs');
    expect(button('Undo dot ball')).toBeVisible();
  });

  it('goes back into the over with undo', async () => {
    await open({ match: play([[quiet]]) });
    await click('Undo dot ball');
    expect(screen.getByText('L. Weber · bowling')).toBeVisible();
  });
});

describe('after an innings', () => {
  it('shows the target and starts the second innings', async () => {
    const match = play([firstInnings]);
    await open({ match });
    const target = (match.innings[0]?.state.runs ?? 0) + 1;
    expect(
      screen.getByRole('heading', { name: `Northgate Foxes need ${String(target)} to win` }),
    ).toBeVisible();
    await click('Start second innings');
    expect(screen.getByText(`Northgate Foxes to bat · target ${String(target)}`)).toBeVisible();
    pick(/A\. Novak/);
    await click('Start innings');
    expect(screen.getByText(`Need ${String(target)} from 36 balls`)).toBeVisible();
    await click('Undo start');
    expect(screen.getByRole('heading', { name: /to win/ })).toBeVisible();
  });

  it('shows the result, which undo can still take back', async () => {
    await open({
      match: play([
        [['1', '0', '0', '0', '0', '0'], quiet, quiet, quiet, quiet, quiet],
        [['6', '6']],
      ]),
    });
    expect(
      screen.getByRole('heading', { name: 'Northgate Foxes won by 10 wickets' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Finish match' })).toHaveAttribute(
      'href',
      '/en/club/club/matches',
    );
    await click('Undo 6 runs');
    expect(screen.getByRole('group', { name: 'Record a ball' })).toBeVisible();
  });
});

describe('another device', () => {
  it('scores until this one takes over', async () => {
    const { server } = await open({ match: play([[['1', '4']]]), isHeld: true });
    expect(screen.getByRole('heading', { name: 'Another device is scoring now' })).toBeVisible();
    expect(screen.getByText('5/0 (0.2)')).toBeVisible();
    await click('Take over scoring');
    expect(await screen.findByRole('group', { name: 'Record a ball' })).toBeVisible();
    await click('1 run');
    await waitFor(() => {
      expect(server.events).toHaveLength(5);
    });
  });

  it('can take over while this one scores', async () => {
    const { server } = await open({ match: play([[['1']]]) });
    await screen.findByText('All saved');
    await server.takeLock('match', { deviceId: 'other', lastSequence: server.events.length });
    await click('4 runs');
    expect(
      await screen.findByRole('heading', { name: 'Another device is scoring now' }),
    ).toBeVisible();
    expect(screen.getByText(/1 entry was never sent from this device/)).toBeVisible();
  });
});
