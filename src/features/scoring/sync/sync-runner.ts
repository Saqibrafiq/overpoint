import { type AppError, toAppError } from '@/shared/lib/errors';

/** What the scorer sees all the time (FR-OF-05). */
export type SyncStatus =
  | { state: 'saved' }
  | { state: 'waiting'; unsent: number }
  | { state: 'problem'; unsent: number; error: AppError }
  | { state: 'lock-lost'; unsent: number };

interface Options {
  /** Sends what waits, see `syncMatch`. */
  sync: () => Promise<'saved' | 'lock-lost'>;
  countUnsent: () => Promise<number>;
  onStatus: (status: SyncStatus) => void;
  /** Called once when waiting doesn't help any more. */
  onProblem: (error: AppError) => void;
}

const firstDelayMs = 1000;
const longestDelayMs = 60_000;
/** A server that is down for a moment is no reason to worry the scorer. */
const failuresBeforeProblem = 3;

/** Doubles with every failure. The random part keeps many phones from asking all at once. */
const delayAfter = (failures: number) =>
  Math.min(longestDelayMs, firstDelayMs * 2 ** (failures - 1)) * (0.75 + Math.random() / 2);

/** Without a connection the balls just wait. Everything else needs someone to look at it. */
const isProblem = ({ kind, options }: AppError, failures: number) =>
  kind !== 'network' && (!options.retryable || failures >= failuresBeforeProblem);

/** Keeps a match in sync: at every ball, when the connection returns, and after a while. */
export function startSync({ sync, countUnsent, onStatus, onProblem }: Options) {
  let failures = 0;
  let problem: AppError | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | undefined;
  let isRequested = false;
  let isStopped = false;

  const publish = (status: SyncStatus) => {
    if (!isStopped) onStatus(status);
  };

  async function publishWaiting() {
    const unsent = await countUnsent();
    if (problem) publish({ state: 'problem', unsent, error: problem });
    else publish(unsent > 0 ? { state: 'waiting', unsent } : { state: 'saved' });
  }

  async function handleFailure(thrown: unknown) {
    const error = toAppError(thrown);
    failures += 1;
    if (isProblem(error, failures)) {
      if (!problem) onProblem(error);
      problem = error;
    } else if (error.kind === 'network') {
      problem = undefined;
    }
    if (!isStopped) timer = setTimeout(request, delayAfter(failures));
    await publishWaiting();
  }

  async function attempt() {
    try {
      await publishWaiting();
      const outcome = await sync();
      failures = 0;
      problem = undefined;
      if (outcome === 'saved') await publishWaiting();
      else publish({ state: 'lock-lost', unsent: await countUnsent() });
    } catch (thrown) {
      // Counting can fail as well, when the browser closes its database.
      await handleFailure(thrown).catch(onProblemOfStorage);
    }
  }

  function onProblemOfStorage(thrown: unknown) {
    onProblem(toAppError(thrown));
  }

  /** One attempt at a time. A ball that comes in meanwhile gets the next one. */
  function request() {
    isRequested = true;
    if (isStopped || running) return;
    clearTimeout(timer);
    isRequested = false;
    running = attempt().finally(() => {
      running = undefined;
      if (isRequested) request();
    });
  }

  window.addEventListener('online', request);
  document.addEventListener('visibilitychange', request);
  request();

  return {
    request,
    stop: () => {
      isStopped = true;
      clearTimeout(timer);
      window.removeEventListener('online', request);
      document.removeEventListener('visibilitychange', request);
    },
  };
}
