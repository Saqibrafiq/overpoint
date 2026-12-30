import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { build } from 'vite';
import type * as EventStore from '../src/features/scoring/sync/event-store';
import { recorded } from '../src/features/scoring/testing/events';
import { expect, test } from './fixtures';

/**
 * The scorer's database in the real browser engines, on an empty page of the app's own address.
 * The scoring screen has its own tests; these are about what the browser keeps.
 */
declare const store: typeof EventStore;

let script: string;

test.beforeAll(async () => {
  const output = await build({
    configFile: false,
    logLevel: 'error',
    resolve: { tsconfigPaths: true },
    build: {
      write: false,
      lib: {
        entry: 'src/features/scoring/sync/event-store.ts',
        name: 'store',
        formats: ['iife'],
      },
    },
  });
  const [bundle] = [output].flat();
  if (!bundle || !('output' in bundle)) throw new Error('Nothing was built');
  script = bundle.output[0].code;
});

async function open(page: Page) {
  await page.route('**/empty-page', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="en"><title>Storage</title><main><h1>Storage</h1></main></html>',
    }),
  );
  await page.goto('/empty-page');
  await page.addScriptTag({ content: script });
}

const idsOf = (page: Page, match: string) =>
  page.evaluate(
    async (id) => (await store.eventStore.readAll(id)).map(({ event }) => event.id),
    match,
  );

const add = (page: Page, match: string, events: ReturnType<typeof recorded>[]) =>
  page.evaluate(
    async ({ id, added }) => {
      for (const event of added) await store.eventStore.add(id, event);
    },
    { id: match, added: events },
  );

test('keeps every confirmed ball when the page goes away while saving', async ({ page }) => {
  const match = randomUUID();
  await open(page);
  const confirmed: string[] = [];
  await page.exposeFunction('confirm', (id: string) => confirmed.push(id));
  const saving = add(page, match, []).then(() =>
    page.evaluate(
      async ({ id, added }) => {
        const report = (window as unknown as { confirm: (event: string) => Promise<void> }).confirm;
        for (const event of added) {
          await store.eventStore.add(id, event);
          void report(event.event.id);
        }
      },
      { id: match, added: Array.from({ length: 2000 }, (_, index) => recorded(index + 1)) },
    ),
  );
  const interrupted = expect(saving).rejects.toThrow();
  await expect.poll(() => confirmed.length).toBeGreaterThan(5);
  await open(page);
  await interrupted;

  const kept = await idsOf(page, match);
  expect(kept.slice(0, confirmed.length)).toEqual(confirmed);
});

test('refuses a ball that another tab has already saved', async ({ page, context }) => {
  const match = randomUUID();
  const other = await context.newPage();
  await open(page);
  await open(other);
  const [first, second] = [recorded(1), recorded(1)];
  await add(page, match, [first]);
  await expect(add(other, match, [second])).rejects.toThrow('scoredElsewhere');
  expect(await idsOf(other, match)).toEqual([first.event.id]);
  const devices = await Promise.all(
    [page, other].map((tab) => tab.evaluate(() => store.readDeviceId())),
  );
  expect(devices[0]).toBe(devices[1]);
});

test('knows what still has to be sent, and keeps what another phone replaced', async ({ page }) => {
  const match = randomUUID();
  const mine = [1, 2, 3].map((sequence) => recorded(sequence));
  const [first] = mine;
  if (!first) throw new Error('no events');
  const theirs = [first, recorded(2)];
  await open(page);
  await add(page, randomUUID(), [recorded(1)]);
  await add(page, match, mine);

  const result = await page.evaluate(
    async ({ id, sent, server }) => {
      const { eventStore: log } = store;
      const unsent = async () => (await log.readUnsent(id, 50)).map(({ event }) => event.sequence);
      const before = await unsent();
      await log.markSent(sent);
      const after = await unsent();
      await log.markUnsent(id, 2);
      const again = await unsent();
      const setAside = await log.adopt(id, server);
      return { before, after, again, setAside, left: await log.countUnsent(id) };
    },
    { id: match, sent: mine.slice(0, 2), server: theirs },
  );
  expect(result).toEqual({ before: [1, 2, 3], after: [3], again: [2, 3], setAside: 2, left: 0 });
  expect(await idsOf(page, match)).toEqual(theirs.map(({ event }) => event.id));
});
