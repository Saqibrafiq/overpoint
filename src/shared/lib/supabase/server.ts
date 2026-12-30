import { cookies } from 'next/headers';
import { createSessionClient } from './session';

/** Acts as the signed-in user, in pages, server actions and route handlers. */
export async function createClient() {
  const store = await cookies();
  return createSessionClient({
    getAll: () => store.getAll(),
    setAll: (changed) => {
      try {
        for (const { name, value, options } of changed) store.set(name, value, options);
      } catch {
        // Pages can't write cookies. The proxy has renewed the session before they render.
      }
    },
  });
}
