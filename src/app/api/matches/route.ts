import type { NextRequest } from 'next/server';
import { searchResponse } from '@/features/match-browser';

export function GET(request: NextRequest) {
  return searchResponse(request.nextUrl.searchParams.get('q'));
}
