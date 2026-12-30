import { eventsResponse, storeResponse } from '@/features/scoring';

type Context = RouteContext<'/api/matches/[match]/events'>;

export async function GET(_request: Request, { params }: Context) {
  return eventsResponse((await params).match);
}

export async function POST(request: Request, { params }: Context) {
  return storeResponse((await params).match, request);
}
