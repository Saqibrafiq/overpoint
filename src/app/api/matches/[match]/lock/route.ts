import { lockResponse } from '@/features/scoring';

export async function POST(
  request: Request,
  { params }: RouteContext<'/api/matches/[match]/lock'>,
) {
  return lockResponse((await params).match, request);
}
