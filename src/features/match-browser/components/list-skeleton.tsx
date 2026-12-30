import { useTranslations } from 'next-intl';
import { Skeleton } from '@/shared/ui/skeleton';

const rows = Array.from({ length: 6 }, (_, index) => index);

/** The match list while it loads, in the shape of the real one. */
export function ListSkeleton() {
  const t = useTranslations('matches');
  return (
    <div role="status" className="flex flex-col gap-5">
      <span className="sr-only">{t('loading')}</span>
      <Skeleton className="h-16 w-60 rounded-sm" />
      <Skeleton className="h-9 w-full max-w-xl rounded-full" />
      <div className="flex flex-col gap-3">
        {rows.map((row) => (
          <div
            key={row}
            className="flex h-44 flex-col justify-between rounded-md border bg-surface p-5 lg:h-24 lg:flex-row lg:items-center"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-52 max-w-full" />
            <Skeleton className="h-4 w-40" />
          </div>
        ))}
      </div>
    </div>
  );
}
