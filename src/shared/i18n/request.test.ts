// @vitest-environment node
import type { Locale } from 'next-intl';
import { locale as rootLocale } from 'next/root-params';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from './messages';
import getConfig from './request';

vi.mock('next/root-params', () => ({ locale: vi.fn() }));
// The real function only exists in the server build of next-intl and returns its argument.
vi.mock('next-intl/server', () => ({ getRequestConfig: (create: unknown) => create }));

const load = (locale?: Locale) =>
  getConfig((locale ? { locale } : {}) as Parameters<typeof getConfig>[0]);

describe('request config', () => {
  beforeEach(() => {
    vi.mocked(rootLocale).mockResolvedValue('de');
  });

  it('uses the locale from the URL', async () => {
    await expect(load()).resolves.toMatchObject({ locale: 'de', messages: messages.de });
  });

  it('prefers an explicitly requested locale', async () => {
    await expect(load('en')).resolves.toMatchObject({ locale: 'en', messages: messages.en });
  });

  it('responds with not found for an unknown locale', async () => {
    vi.mocked(rootLocale).mockResolvedValue('fr');

    await expect(load()).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
