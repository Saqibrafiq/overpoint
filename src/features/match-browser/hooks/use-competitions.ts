import { useCallback, useState } from 'react';
import { z } from 'zod';
import { fetchJson } from '@/shared/lib/fetch';

type State = { status: 'idle' | 'loading' | 'failed' } | { status: 'ready'; names: string[] };

/** The names of all competitions. There are hundreds, so they load when they are needed. */
export function useCompetitions() {
  const [state, setState] = useState<State>({ status: 'idle' });

  const load = useCallback(async () => {
    if (state.status === 'loading' || state.status === 'ready') return;
    setState({ status: 'loading' });
    const result = await fetchJson('/api/competitions', z.array(z.string()), { retries: 1 });
    setState(result.ok ? { status: 'ready', names: result.value } : { status: 'failed' });
  }, [state.status]);

  return { state, load };
}
