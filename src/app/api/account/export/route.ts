import { exportResponse } from '@/features/auth';

export function GET(request: Request) {
  return exportResponse(request);
}
