import { toAppError } from '@/shared/lib/errors';
import { reportError } from '@/shared/lib/report';
import { readMyData } from './account';

/** The user's data as a file. Signed out, or when it fails, the account page says what to do. */
export async function exportResponse(request: Request) {
  try {
    return Response.json(await readMyData(), {
      headers: {
        'cache-control': 'no-store',
        'content-disposition': 'attachment; filename="overpoint-data.json"',
      },
    });
  } catch (error) {
    if (toAppError(error).kind === 'unauthorized') {
      return Response.redirect(new URL('/account', request.url), 303);
    }
    reportError(error, { feature: 'auth' });
    return Response.json({ error: 'unavailable' }, { status: 503 });
  }
}
