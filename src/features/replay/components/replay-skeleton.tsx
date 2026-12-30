import { useTranslations } from 'next-intl';
import { Skeleton } from '@/shared/ui/skeleton';

/** The replay while it loads, in the shape of the real one. */
export function ReplaySkeleton() {
  const t = useTranslations('replay');
  return (
    <div role="status" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('loading')}</span>
      <div className="flex h-48 flex-col justify-between rounded-lg border bg-surface p-4 md:p-7 lg:h-36 lg:flex-row lg:items-center">
        <Skeleton className="h-12 w-52" />
        <Skeleton className="h-12 w-52" />
        <Skeleton className="h-12 w-60 max-w-full" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3 lg:items-start lg:gap-6">
        <Skeleton className="h-96 rounded-lg lg:col-span-2" />
        <Skeleton className="h-96 rounded-lg" />
      </div>
    </div>
  );
}
