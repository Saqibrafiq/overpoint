import { notFound } from 'next/navigation';
import { env } from '@/shared/config/env';
import { CrashButtons } from './crash-buttons';

/** Lets E2E tests trigger real errors. A normal build answers with not found. */
export default function TestErrorPage() {
  if (!env.ENABLE_TEST_ROUTES) notFound();
  return <CrashButtons />;
}
