import type { Page } from '@playwright/test';
import { readEmail } from '../test/local-supabase';
import { expect, waitForHydration } from './fixtures';

/** Fills in the sign-in page and returns the link from the email. */
export async function requestLink(page: Page, address: string) {
  await waitForHydration(page.getByLabel('Email'));
  await page.getByLabel('Email').fill(address);
  await page.getByRole('button', { name: 'Send me a link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeFocused();
  return (await readEmail(address)).link.href;
}

/** Presses the button on the page that the link opens. */
export async function confirm(page: Page) {
  const button = page.getByRole('main').getByRole('button', { name: 'Sign in' });
  await waitForHydration(button);
  await button.click();
}
