import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { play } from '../testing/scoring-match';
import { busy, button, click, open, pick, quiet } from '../testing/screen';

vi.mock('@/shared/lib/report', () => ({ reportError: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

const firstInnings = [busy, quiet, busy, quiet, busy, quiet];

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
