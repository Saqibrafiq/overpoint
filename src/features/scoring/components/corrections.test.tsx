import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { play } from '../testing/scoring-match';
import { button, choose, click, facing, open, pick, quiet } from '../testing/screen';

vi.mock('@/shared/lib/report', () => ({ reportError: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

const whatChanges = () => screen.getByText('What changes').parentElement;

describe('correcting a ball', () => {
  it('shows what changes, saves it, and can be undone', async () => {
    const { server } = await open({ match: play([[['4', '0', '0']]]) });
    await click('More', 'Correct a ball', /^0\.1/);
    expect(button('Save correction')).toBeDisabled();
    await click('1 run');
    const changes = whatChanges();
    expect(changes).toHaveTextContent('Total4/0 → 1/0');
    expect(changes).toHaveTextContent('A. Novak4 (3) → 1 (1)');
    expect(changes).toHaveTextContent('change ends here: 0.2 and 0.3');
    await click('Save correction');
    expect(screen.getByText('1/0')).toBeVisible();
    expect(facing()).toHaveTextContent('B. Costa');
    await waitFor(() => {
      expect(server.events.at(-1)?.event.type).toBe('delivery_corrected');
    });
    await click('Undo correction');
    expect(screen.getByText('4/0')).toBeVisible();
  });

  it('can turn a ball into an extra or a wicket', async () => {
    await open({ match: play([[['0']]]) });
    await click('More', 'Correct a ball', /^0\.1/, 'Extras');
    pick('No-ball');
    await click('Add 1 extra');
    expect(whatChanges()).toHaveTextContent('Total0/0 → 1/0');
    await click('Wicket');
    pick('Caught');
    expect(button('Use this wicket')).toBeDisabled();
    choose('Fielder', 'm');
    await click('Use this wicket');
    expect(whatChanges()).toHaveTextContent('Total0/0 → 0/1');
    await click('Save correction');
    expect(screen.getByText('0/1')).toBeVisible();
    expect(facing()).toHaveTextContent('C. Lind');
  });

  it('can change the fielder, who faced and who bowled', async () => {
    const { server } = await open({ match: play([[['0', 'run out']]]) });
    await click('More', 'Correct a ball', /^0\.2.*run out/, 'Wicket');
    choose('Fielder', 'n');
    await click('Use this wicket');
    pick('B. Costa');
    choose('Bowler of this over', 'm');
    await click('Save correction');
    expect(screen.getByText('M. Rossi · bowling')).toBeVisible();
    await waitFor(() => {
      expect(server.events.at(-1)?.event).toMatchObject({
        payload: {
          corrections: [
            { ball: { delivery: { batter: 'b', bowler: 'm', dismissals: [{ fielders: ['n'] }] } } },
            { ball: { delivery: { batter: 'a', bowler: 'm' } } },
          ],
        },
      });
    });
  });

  it('explains when later balls do not fit', async () => {
    await open({ match: play([[['0', 'lbw', '1', 'lbw']]]) });
    await click('More', 'Correct a ball', /^0\.1/, 'Wicket');
    pick('Bowled');
    await click('Use this wicket');
    expect(screen.getByRole('alert')).toHaveTextContent('don’t fit');
    expect(button('Save correction')).toBeDisabled();
  });

  it('lists the older overs and the innings before, and leads back', async () => {
    await open({ match: play([[quiet, quiet, quiet, quiet, quiet, quiet], [['0']]]) });
    await click('More', 'Correct a ball');
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2);
    await click('Show older overs');
    expect(screen.getByText('Over 1 · Harbourside Kestrels')).toBeVisible();
    await click('Back to scoring');
    expect(screen.getByRole('group', { name: 'Record a ball' })).toBeVisible();
  });
});

describe('players', () => {
  it('can retire, and the next batter comes in', async () => {
    await open({ match: play([[['1']]]) });
    await click('More', 'Retired batter');
    pick('B. Costa');
    pick('Retired out');
    choose('Next batter', 'd');
    await click('Save');
    expect(screen.getByText('1/1')).toBeVisible();
    expect(facing()).toHaveTextContent('D. Moreau');
    expect(button('Undo retired')).toBeVisible();
  });

  it('keep the ends that were swapped by hand', async () => {
    await open({ match: play([[['0']]]) });
    await click('Swap ends', 'More', 'Penalty runs');
    pick('Harbourside Kestrels');
    await click('Add 5 penalty runs');
    expect(screen.getByText('5/0')).toBeVisible();
    expect(facing()).toHaveTextContent('B. Costa');
  });

  it('can be injured while bowling or batting', async () => {
    await open({ match: play([[['0']]]) });
    await click('More', 'Injured player');
    pick('L. Weber (bowling)');
    choose('Who finishes the over?', 'o');
    await click('Save');
    expect(screen.getByText('O. Keane · bowling')).toBeVisible();
    await click('More', 'Injured player');
    await click('Save');
    expect(facing()).toHaveTextContent('C. Lind');
    expect(screen.getAllByText('0/0')[0]).toBeVisible();
  });
});

describe('the match', () => {
  it('can have fewer overs, and a new target between the innings', async () => {
    await open({ match: play([[quiet, quiet, quiet, quiet, quiet, quiet]]) });
    await click('More', 'Fewer overs', 'Overs per side: less');
    choose('Runs needed to win', 'x');
    expect(button('Save')).toBeDisabled();
    choose('Runs needed to win', '11');
    await click('Save');
    expect(screen.getByRole('heading', { name: 'Northgate Foxes need 11 to win' })).toBeVisible();
    expect(screen.getByText(/from 5 overs/)).toBeVisible();
  });

  it('allows a new bowler before the first ball of an over', async () => {
    await open({ match: play([[quiet]]) });
    pick(/M\. Rossi/);
    await click('Start over 2', 'More', 'Change bowler');
    expect(screen.getByRole('heading', { name: 'End of over 1' })).toBeVisible();
  });

  it('explains how another device takes over', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.assign(navigator, { clipboard: { writeText } });
    await open({ match: play([[['0']]]) });
    await screen.findByText('All saved');
    await click('More', 'Hand over scoring');
    expect(screen.getByText(/Everything is saved/)).toBeVisible();
    await click('Send link');
    expect(writeText).toHaveBeenCalledWith(window.location.href);
  });

  it('can end an innings and the match early, and undo that', async () => {
    await open({ match: play([[['4']]]) });
    await click('More', 'End innings');
    pick('Stopped early');
    await click('End innings');
    expect(screen.getByRole('heading', { name: 'Northgate Foxes need 5 to win' })).toBeVisible();
    await click('More');
    expect(within(screen.getByRole('dialog')).queryByText('End innings')).toBeNull();
    await click('End match');
    pick('Northgate Foxes win');
    await click('End match');
    expect(
      screen.getByRole('heading', { name: 'Northgate Foxes won, match awarded' }),
    ).toBeVisible();
    await click('Undo end', 'Undo end');
    expect(screen.getByText('4/0')).toBeVisible();
  });
});
