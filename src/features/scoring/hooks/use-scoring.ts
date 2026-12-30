'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { MatchEvent } from '@/domain/events/events';
import type { MatchState } from '@/domain/events/state';
import { AppError, toAppError } from '@/shared/lib/errors';
import { reportError } from '@/shared/lib/report';
import { matchEventSchema } from '@/shared/match-events/schema';
import { type EventDraft, lastPlay, preview } from '../domain/match-view';
import { createUlid } from '../domain/ulid';
import type { RecordedEvent } from '../schemas';
import type { EventLog } from '../sync/event-log';
import { eventStore, readDeviceId } from '../sync/event-store';
import { openMatch, type OpenedMatch } from '../sync/open-match';
import { type Remote, remote } from '../sync/remote';
import { readSwappedEnds, saveSwappedEnds } from '../sync/swapped-ends';
import { claimMatch, keepInSync } from '../sync/sync-match';
import { startSync, type SyncStatus } from '../sync/sync-runner';

/** Passed in by stories and tests, which have no database and no server. */
export interface ScoringParts {
  log: EventLog;
  remote: Remote;
  readDeviceId: () => Promise<string>;
}

const browserParts: ScoringParts = { log: eventStore, remote, readDeviceId };

type State = { phase: 'loading' } | { phase: 'failed'; error: unknown } | OpenedMatch;
type MessageKey = AppError['messageKey'];

function reportSync(error: AppError, matchId: string) {
  const isExpected = error.kind === 'unauthorized' || error.kind === 'forbidden';
  reportError(isExpected ? error : new AppError('sync', 'sync', { cause: error }), {
    feature: 'scoring',
    matchId,
  });
}

/** Checked against the schema first, so the phone never stores what the server would refuse. */
const toRecorded = (event: MatchEvent): RecordedEvent => ({
  event: matchEventSchema.parse({ ...event, version: 1 }),
  recordedAt: new Date().toISOString(),
});

/** Every draft has to be possible before the first one is saved. */
function applyAll(match: MatchState | null, drafts: readonly EventDraft[]) {
  return drafts.reduce((before, draft) => {
    const result = preview(before, draft, createUlid());
    if (!result.ok) throw new AppError('validation', 'validation');
    return result.value;
  }, match);
}

/** A short buzz, where the device can do that. */
function vibrate() {
  if ('vibrate' in navigator) navigator.vibrate(10);
}

/** A match on the scorer's device: saved first, shown at once, and sent when possible. */
export function useScoring(matchId: string, parts = browserParts) {
  const [state, setState] = useState<State>({ phase: 'loading' });
  const [sync, setSync] = useState<SyncStatus>({ state: 'saved' });
  const [failure, setFailure] = useState<MessageKey | null>(null);
  const [swappedAfter, setSwappedAfter] = useState<string | null>(null);
  const [visit, setVisit] = useState(0);
  const runner = useRef<ReturnType<typeof startSync>>(undefined);
  // Set until the screen shows what the last tap did, so a second tap can't use old names.
  const isBusy = useRef(false);

  const reopen = useCallback(() => {
    setVisit((count) => count + 1);
  }, []);

  useEffect(() => {
    let isCurrent = true;
    async function open() {
      const deviceId = await parts.readDeviceId();
      const syncParts = { ...parts, deviceId };
      const opened = await openMatch(syncParts, matchId);
      if (!isCurrent) return;
      setState(opened);
      setSwappedAfter(readSwappedEnds(matchId));
      if (opened.phase === 'held') return;
      runner.current = startSync({
        sync: () => keepInSync(syncParts, matchId),
        countUnsent: () => parts.log.countUnsent(matchId),
        onStatus: (status) => {
          setSync(status);
          if (status.state === 'lock-lost') reopen();
        },
        onProblem: (error) => {
          reportSync(error, matchId);
        },
      });
    }
    open().catch((error: unknown) => {
      if (isCurrent) setState({ phase: 'failed', error });
    });
    return () => {
      isCurrent = false;
      runner.current?.stop();
      runner.current = undefined;
    };
  }, [matchId, parts, visit, reopen]);

  useEffect(() => {
    isBusy.current = false;
  }, [state]);

  const match = state.phase === 'ready' ? state.match : null;

  async function save(drafts: readonly EventDraft[]) {
    const next = applyAll(match, drafts);
    const added = (next?.events ?? []).slice(match?.events.length ?? 0).map(toRecorded);
    for (const recorded of added) await parts.log.add(matchId, recorded);
    return next;
  }

  function swapAfter(eventId: string | null) {
    saveSwappedEnds(matchId, eventId);
    setSwappedAfter(eventId);
  }

  /** Saves events on the device and then shows them. Swapped: the batters changed ends since. */
  async function record(drafts: readonly EventDraft[], { isSwapped = false } = {}) {
    if (isBusy.current) return;
    isBusy.current = true;
    try {
      const next = await save(drafts);
      if (isSwapped) swapAfter(lastPlay(next)?.id ?? null);
      setFailure(null);
      setState({ phase: 'ready', match: next });
      vibrate();
      runner.current?.request();
    } catch (thrown) {
      isBusy.current = false;
      const error = toAppError(thrown);
      reportError(error, { feature: 'scoring', matchId });
      setFailure(error.messageKey);
    }
  }

  const last = lastPlay(match);
  const isSwapped = swappedAfter !== null && swappedAfter === last?.id;

  return {
    state,
    sync,
    failure,
    isSwapped,
    lastPlay: last,
    record,
    undo: async () => {
      if (last) await record([{ type: 'delivery_undone', payload: { eventId: last.id } }]);
    },
    swapEnds: () => {
      swapAfter(isSwapped ? null : (last?.id ?? null));
    },
    syncNow: () => runner.current?.request(),
    /** Takes over from the other phone. Returns how many balls were set aside. */
    takeOver: async () => {
      const deviceId = await parts.readDeviceId();
      const setAside = await claimMatch({ ...parts, deviceId }, matchId, { isForced: true });
      reopen();
      return setAside === 'held' ? 0 : setAside;
    },
  };
}

export type Scoring = ReturnType<typeof useScoring>;
