import type { Page } from '@playwright/test';
import { addMatch, addSquad, createClub, join, newAddress, readEvents } from './club';
import { expect, test, waitForHydration } from './fixtures';

const squad = Array.from({ length: 6 }, (_, index) => `Player ${String.fromCharCode(65 + index)}`);

/** A scorer in front of a match that is ready to start. */
async function openMatch(page: Page) {
  const admin = newAddress();
  await join(page, { invitation: await createClub('Kestrels', admin), address: admin });
  const clubId = /\/club\/([\w-]+)/.exec(page.url())?.[1] ?? '';
  await addSquad(clubId, squad);
  const matchId = await addMatch(clubId);
  await page.goto(`/en/club/${clubId}/matches`);
  return { matchId, url: `/en/club/${clubId}/matches/${matchId}/score` };
}

const tap = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true }).click();
const pick = (page: Page, name: string | RegExp) =>
  page.getByRole('radio', { name }).check({ force: true });
const score = (page: Page, text: string) =>
  expect(page.getByRole('main').getByText(`Kestrels: ${text}`)).toBeVisible();
const allSaved = (page: Page) =>
  expect(page.getByText('All saved', { exact: true })).toBeVisible({ timeout: 15_000 });

async function startInnings(page: Page, bowler: RegExp) {
  await pick(page, bowler);
  await tap(page, 'Start innings');
  await expect(page.getByRole('group', { name: 'Record a ball' })).toBeVisible();
}

async function bowl(page: Page, runs: readonly number[]) {
  for (const count of runs) {
    await tap(page, count === 1 ? '1 run' : `${String(count)} runs`);
  }
}

/** Every event once and in order: nothing lost and nothing twice. */
async function expectEvents(matchId: string, count: number) {
  await expect.poll(async () => (await readEvents(matchId)).length).toBe(count);
  const events = await readEvents(matchId);
  expect(events.map(({ sequence }) => sequence)).toEqual(events.map((_, index) => index + 1));
}

test('a match is scored from the first ball to the result', async ({ page }) => {
  test.slow();
  const { matchId } = await openMatch(page);
  await page.getByRole('link', { name: 'Start scoring: match against Northgate Foxes' }).click();
  await expect(page.getByRole('heading', { name: 'Start first innings' })).toBeVisible();
  await startInnings(page, /Fox 1/);

  await bowl(page, [1, 4, 0]);
  await tap(page, 'Extras');
  await pick(page, 'No-ball');
  await tap(page, 'Add 1 extra');
  await expect(page.getByText('Free hit', { exact: true })).toBeVisible();
  await bowl(page, [0]);
  await tap(page, 'Wicket');
  await pick(page, 'Caught');
  await page.getByLabel('Fielder').selectOption({ label: 'Fox 3' });
  await tap(page, 'Save wicket · 6/1');
  await score(page, '6/1');
  await bowl(page, [2]);

  await expect(page.getByRole('heading', { name: 'End of over 1' })).toBeVisible();
  for (const [over, bowler] of [/Fox 2/, /Fox 1/, /Fox 2/, /Fox 1/].entries()) {
    await pick(page, bowler);
    await tap(page, `Start over ${String(over + 2)}`);
    await bowl(page, [0, 0, 0, 0, 0, 0]);
  }

  await expect(page.getByRole('heading', { name: 'Northgate Foxes need 9 to win' })).toBeVisible();
  await tap(page, 'Start second innings');
  await startInnings(page, /Player A/);
  await bowl(page, [6, 4]);
  await expect(
    page.getByRole('heading', { name: 'Northgate Foxes won by 5 wickets' }),
  ).toBeVisible();
  await allSaved(page);
  await expectEvents(matchId, 1 + 1 + 7 + 24 + 1 + 2);
  await page.getByRole('link', { name: 'Finish match' }).click();
  await expect(page.getByRole('heading', { name: 'Our matches' })).toBeVisible();
});

test('no ball is lost or counted twice on a bad connection', async ({ page, context }) => {
  test.slow();
  const { matchId, url } = await openMatch(page);
  await page.goto(url);
  await startInnings(page, /Fox 1/);
  await bowl(page, [1]);
  await allSaved(page);

  // The server stores a ball, but its answer gets lost on the way back.
  await page.route(
    '**/api/matches/*/events',
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await bowl(page, [4]);
  await allSaved(page);
  await expectEvents(matchId, 4);

  // Reloading in the middle of an over goes on where it was.
  await page.reload();
  await score(page, '5/0');
  await waitForHydration(page.getByRole('button', { name: '0 runs' }));

  await context.setOffline(true);
  await bowl(page, [0, 2, 0]);
  await tap(page, 'Undo dot ball');
  await score(page, '7/0');
  await expect(page.getByText(/No signal/)).toBeVisible();
  await expectEvents(matchId, 4);
  await context.setOffline(false);
  await allSaved(page);
  await expectEvents(matchId, 8);
});

test('mistakes can be corrected, and a match can end early', async ({ page }) => {
  test.slow();
  const { matchId, url } = await openMatch(page);
  await page.goto(url);
  await startInnings(page, /Fox 1/);
  await bowl(page, [4, 0]);

  await tap(page, 'More');
  await tap(page, 'Correct a ball');
  await page.getByRole('button', { name: /^0\.1/ }).click();
  await tap(page, '1 run');
  await expect(page.getByText('The batters also change ends here: 0.2')).toBeVisible();
  await tap(page, 'Save correction');
  await score(page, '1/0');

  await tap(page, 'More');
  await tap(page, 'Retired batter');
  await tap(page, 'Save');
  await expect(page.getByText('Player C', { exact: true })).toBeVisible();
  await allSaved(page);

  // The server works out the same match from the events.
  await page.reload();
  await score(page, '1/0');
  const more = page.getByRole('button', { name: 'More', exact: true });
  await waitForHydration(more);
  await more.click();
  await tap(page, 'End match');
  await page.getByRole('dialog').getByRole('button', { name: 'End match' }).click();
  await expect(page.getByRole('heading', { name: 'No result' })).toBeVisible();
  await allSaved(page);
  await expectEvents(matchId, 7);
});

test('another device takes over with every ball', async ({ page, browser }) => {
  test.slow();
  const { matchId, url } = await openMatch(page);
  await page.goto(url);
  await startInnings(page, /Fox 1/);
  await bowl(page, [1, 4]);
  await allSaved(page);

  // The same account on a second device, which knows nothing of the first one.
  const second = await browser.newContext({ storageState: await page.context().storageState() });
  const other = await second.newPage();
  await other.goto(new URL(url, page.url()).href);
  await expect(other.getByRole('heading', { name: 'Another device is scoring now' })).toBeVisible();
  await tap(other, 'Take over scoring');
  await score(other, '5/0');
  await bowl(other, [6]);
  await allSaved(other);

  // The first device notices with its next ball, and keeps that ball without counting it.
  await bowl(page, [2]);
  await expect(page.getByRole('heading', { name: 'Another device is scoring now' })).toBeVisible();
  await expect(page.getByText(/1 entry was never sent from this device/)).toBeVisible();
  await expectEvents(matchId, 5);
  await second.close();
});
