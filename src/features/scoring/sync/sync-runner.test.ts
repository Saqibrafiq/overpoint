import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { startSync, type SyncStatus } from './sync-runner';

const network = new AppError('network', 'network', { retryable: true });
const down = new AppError('unavailable', 'unavailable', { retryable: true });
const signedOut = new AppError('unauthorized', 'signInFirst');

let stop: (() => void) | undefined;
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  stop?.();
  vi.useRealTimers();
});

const flush = () => vi.advanceTimersByTimeAsync(0);

function start(unsent = 0) {
  const waiting = { unsent };
  const statuses: SyncStatus[] = [];
  const onProblem = vi.fn();
  const sync = vi.fn<() => Promise<'saved' | 'lock-lost'>>(() => {
    waiting.unsent = 0;
    return Promise.resolve('saved');
  });
  const run = () => {
    const runner = startSync({
      sync,
      countUnsent: () => Promise.resolve(waiting.unsent),
      onStatus: (status) => statuses.push(status),
      onProblem,
    });
    stop = runner.stop;
    return runner;
  };
  return { waiting, sync, onProblem, run, status: () => statuses.at(-1), statuses };
}

it('sends what waits, and then says that all is saved', async () => {
  const match = start(2);
  match.run();
  await flush();
  expect(match.statuses).toEqual([{ state: 'waiting', unsent: 2 }, { state: 'saved' }]);
});

it('waits longer after every failure, and never calls a missing connection a problem', async () => {
  const match = start(1);
  match.sync.mockRejectedValue(network);
  match.run();
  await vi.advanceTimersByTimeAsync(4 * 60_000);
  expect(match.sync.mock.calls.length).toBeGreaterThan(6);
  expect(match.sync.mock.calls.length).toBeLessThan(14);
  expect(match.status()).toEqual({ state: 'waiting', unsent: 1 });
  expect(match.onProblem).not.toHaveBeenCalled();
});

it('tries at once when the connection returns', async () => {
  const match = start(1);
  match.sync.mockRejectedValueOnce(network);
  match.run();
  await flush();
  window.dispatchEvent(new Event('online'));
  await flush();
  expect(match.status()).toEqual({ state: 'saved' });
});

it('reports a server that stays down once, and recovers', async () => {
  const match = start(3);
  match.sync.mockRejectedValue(down);
  match.run();
  await flush();
  expect(match.status()).toEqual({ state: 'waiting', unsent: 3 });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(match.status()).toEqual({ state: 'problem', unsent: 3, error: down });
  expect(match.onProblem).toHaveBeenCalledOnce();

  match.sync.mockResolvedValue('saved');
  match.waiting.unsent = 0;
  await vi.advanceTimersByTimeAsync(90_000);
  expect(match.status()).toEqual({ state: 'saved' });
});

it('shows at once what waiting can not solve', async () => {
  const match = start(1);
  match.sync.mockRejectedValue(signedOut);
  match.run();
  await flush();
  expect(match.status()).toMatchObject({ state: 'problem', error: signedOut });
});

it('says when another phone took over, and how many balls were left', async () => {
  const match = start(2);
  match.sync.mockResolvedValue('lock-lost');
  match.run();
  await flush();
  expect(match.status()).toEqual({ state: 'lock-lost', unsent: 2 });
});

it('sends one after the other, and does not forget a ball that comes in meanwhile', async () => {
  const match = start(1);
  let finish: (outcome: 'saved') => void = () => undefined;
  match.sync.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  const { request } = match.run();
  await flush();
  request();
  request();
  await flush();
  expect(match.sync).toHaveBeenCalledOnce();
  finish('saved');
  await flush();
  expect(match.sync).toHaveBeenCalledTimes(2);
});

it('reports a phone that can not read its own storage', async () => {
  const broken = new AppError('unexpected', 'notSaved');
  const onProblem = vi.fn();
  ({ stop } = startSync({
    sync: () => Promise.resolve('saved'),
    countUnsent: () => Promise.reject(broken),
    onStatus: () => undefined,
    onProblem,
  }));
  await flush();
  expect(onProblem).toHaveBeenCalledWith(broken);
});

it('is quiet after it was stopped', async () => {
  const match = start(1);
  match.sync.mockRejectedValue(network);
  const runner = match.run();
  await flush();
  runner.stop();
  const calls = match.sync.mock.calls.length;
  window.dispatchEvent(new Event('online'));
  runner.request();
  await vi.advanceTimersByTimeAsync(120_000);
  expect(match.sync).toHaveBeenCalledTimes(calls);
});
