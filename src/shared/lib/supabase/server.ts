import { cookies } from 'next/headers';
import { createSessionClient } from './session';

/** For server actions and route handlers, which may write the session cookies. */
export async function createClient() {
  const store = await cookies();
  return createSessionClient({
    getAll: () => store.getAll(),
    setAll: (changed) => {
      for (const { name, value, options } of changed) store.set(name, value, options);
    },
  });
}
