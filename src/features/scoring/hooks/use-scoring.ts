'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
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

const keepEnds: ReadonlySet<EventDraft['type']> = new Set([
  'batter_retired',
  'player_replaced',
  'penalty_runs',
  'overs_reduced',
  'delivery_corrected',
]);

const strikerOf = (match: MatchState | null) => match?.innings.at(-1)?.state.ends.striker;

/** Whether ends that were swapped by hand stay swapped after these events. */
function keepsSwap(drafts: readonly EventDraft[], was: MatchState | null, is: MatchState | null) {
  return drafts.every(
    ({ type }) =>
      keepEnds.has(type) && (type !== 'delivery_corrected' || strikerOf(was) === strikerOf(is)),
  );
}

interface Now {
  match: MatchState | null;
  isSwapped: boolean;
}

interface Entry {
  /** A function gets the match as it is when its turn comes, after the taps before it. */
  drafts: readonly EventDraft[] | ((now: Now) => readonly EventDraft[]);
  /** The batters changed ends after it. */
  isSwapped: boolean;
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
  // Set until the screen shows what the last tap did. Faster taps wait, so none is lost.
  const isBusy = useRef(false);
  const waiting = useRef<Entry[]>([]);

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

  const match = state.phase === 'ready' ? state.match : null;
  const last = lastPlay(match);
  const isSwapped = swappedAfter !== null && swappedAfter === last?.id;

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

  /** Saves events on the device and then shows them. */
  async function saveAndShow(drafts: readonly EventDraft[], swaps: boolean) {
    try {
      const next = await save(drafts);
      const staysSwapped = isSwapped && keepsSwap(drafts, match, next);
      if (swaps || staysSwapped) swapAfter(lastPlay(next)?.id ?? null);
      setFailure(null);
      setState({ phase: 'ready', match: next });
      vibrate();
      runner.current?.request();
    } catch (thrown) {
      isBusy.current = false;
      // What came after it may not fit any more. The scorer sees the error and looks.
      waiting.current = [];
      const error = toAppError(thrown);
      reportError(error, { feature: 'scoring', matchId });
      setFailure(error.messageKey);
    }
  }

  /** Null if there is nothing to do any more. */
  function start({ drafts, isSwapped: swaps }: Entry) {
    const events = typeof drafts === 'function' ? drafts({ match, isSwapped }) : drafts;
    if (events.length === 0) return null;
    isBusy.current = true;
    return saveAndShow(events, swaps);
  }

  async function record(drafts: Entry['drafts'], { isSwapped: swaps = false } = {}) {
    const entry = { drafts, isSwapped: swaps };
    if (isBusy.current) waiting.current.push(entry);
    else await start(entry);
  }

  const goOn = useEffectEvent(() => {
    isBusy.current = false;
    let started: Promise<void> | null = null;
    while (!started && waiting.current.length > 0) {
      const entry = waiting.current.shift();
      started = entry ? start(entry) : null;
    }
  });
  useEffect(() => {
    goOn();
  }, [state]);

  return {
    state,
    sync,
    failure,
    isSwapped,
    lastPlay: last,
    record,
    undo: () =>
      record((now) => {
        const play = lastPlay(now.match);
        return play ? [{ type: 'delivery_undone', payload: { eventId: play.id } }] : [];
      }),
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
