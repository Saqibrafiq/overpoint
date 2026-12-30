'use client';

import { useEffect } from 'react';

/** Keeps the screen on while someone scores (FR-SC-11). Browsers let go when the page is hidden. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let isActive = true;
    async function keepOn() {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (!isActive) await lock.release();
      } catch {
        // Refused, for example when the battery is low. Scoring works without it.
      }
    }
    const onVisible = () => void keepOn();
    void keepOn();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      isActive = false;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release().catch(() => undefined);
    };
  }, []);
}
