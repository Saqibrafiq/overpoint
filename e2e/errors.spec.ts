import { expect, test, waitForHydration } from './fixtures';

const notFound = [
  { path: '/en/does-not-exist', title: 'This page left the chart' },
  { path: '/en/match/999', title: 'This page left the chart' },
  { path: '/de/match/does-not-exist', title: 'Diese Seite ist vom Kurs abgekommen' },
];

for (const { path, title } of notFound) {
  test(`${path} shows the not-found page`, async ({ page }) => {
    const response = await page.goto(path);

    expect(response?.status()).toBe(404);
    const heading = page.getByRole('heading', { level: 1, name: title });
    await expect(heading).toBeVisible();
    await expect(heading).toBeFocused();
  });
}

test('a crash shows the error page, and trying again recovers', async ({ page }) => {
  await page.goto('/en/test-error');
  const crash = page.getByRole('button', { name: 'Crash page' });
  await waitForHydration(crash);
  await crash.click();

  await expect(
    page.getByRole('heading', { level: 1, name: 'Something broke on our side' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(crash).toBeVisible();
});

test('a crash in one section leaves the rest of the page alone', async ({ page }) => {
  await page.goto('/en/test-error');
  const crash = page.getByRole('button', { name: 'Crash section' });
  await waitForHydration(crash);
  await crash.click();

  await expect(page.getByRole('alert').getByText('This part didn’t load')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Crash page' })).toBeVisible();
});

test('losing the connection shows a notice', async ({ page, context }) => {
  await page.goto('/en');
  await waitForHydration(page.getByRole('button', { name: 'Switch between light and dark theme' }));

  await context.setOffline(true);
  await expect(page.getByText('You’re offline')).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText('You’re back online')).toBeVisible();
});
