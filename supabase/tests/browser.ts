import { vi } from 'vitest';
import { readLocalSupabase } from '../../test/local-supabase';

/** The cookies of the browser that calls the server actions. */
export const cookies = new Map<string, string>();

/** Stands in for next/headers, which only works inside a request. */
export const nextHeaders = {
  headers: () => Promise.resolve(new Headers({ origin: 'http://localhost:3000' })),
  cookies: () =>
    Promise.resolve({
      getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
      set: (name: string, value: string) =>
        value ? cookies.set(name, value) : cookies.delete(name),
    }),
};

export function useLocalSupabase() {
  for (const [name, value] of Object.entries(readLocalSupabase())) vi.stubEnv(name, value);
}
