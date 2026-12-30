import { setupServer } from 'msw/node';

/** Shared mock server. Add handlers per test with `server.use(…)`. */
export const server = setupServer();
