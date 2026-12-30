import type { BrowserOptions } from '@sentry/nextjs';

/**
 * Shared by the browser, server and edge setups. Errors only: no tracing and no session replay.
 * Sentry collects most request data unless told not to, so every category is switched off here.
 */
export const sentryOptions = {
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    mcp: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    hostName: false,
    stackFrameVariables: false,
  },
} satisfies BrowserOptions;
