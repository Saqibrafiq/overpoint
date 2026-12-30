import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { readEmail } from '../test/local-supabase';
import { expect, test, waitForHydration } from './fixtures';

async function requestLink(page: Page, address: string) {
  await waitForHydration(page.getByLabel('Email'));
  await page.getByLabel('Email').fill(address);
  await page.getByRole('button', { name: 'Send me a link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeFocused();
  return (await readEmail(address)).link.href;
}

async function confirm(page: Page) {
  const button = page.getByRole('main').getByRole('button', { name: 'Sign in' });
  await waitForHydration(button);
  await button.click();
}

test('signs in with an emailed link, exports the data and deletes the account', async ({
  page,
}) => {
  const address = `${randomUUID()}@example.com`;
  await page.goto('/en/account');
  await expect(page).toHaveURL(/\/en\/sign-in\?next=/);

  const link = await requestLink(page, address);
  await page.goto(link);
  await confirm(page);

  await expect(page).toHaveURL(/\/en\/account$/);
  await expect(page.getByText(address)).toBeVisible();

  const started = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download' }).click();
  const file = await (await started).path();
  expect(await readFile(file, 'utf8')).toContain(address);

  await page.getByRole('button', { name: 'Delete account' }).click();
  await page.getByRole('button', { name: 'Delete for good' }).click();
  await expect(page.getByText('Your account is deleted')).toBeVisible();
  await expect(page).toHaveURL(/\/en$/);

  await page.goto('/en/account');
  await expect(page).toHaveURL(/\/en\/sign-in/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('signs out, and a used link offers a new one', async ({ page }) => {
  await page.goto('/en/sign-in?next=/en/account');
  const link = await requestLink(page, `${randomUUID()}@example.com`);
  await page.goto(link);
  await confirm(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/en$/);

  await page.goto(link);
  await confirm(page);
  await expect(page.getByText('This link has expired or was already used')).toBeVisible();
  await page.getByRole('link', { name: 'Get a new link' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('explains a wrong email address next to the field', async ({ page }) => {
  await page.goto('/de/sign-in');
  const field = page.getByLabel('E-Mail');
  await waitForHydration(field);
  await field.fill('nobody');
  await page.getByRole('button', { name: 'Link schicken' }).click();

  await expect(field).toBeFocused();
  await expect(field).toHaveAccessibleDescription(/name@example\.com/);
});
