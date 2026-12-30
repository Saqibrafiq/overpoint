import { type ReactNode, Suspense } from 'react';
import { cn } from '@/shared/lib/cn';
import { Skeleton } from '../skeleton';

const widths = {
  narrow: 'max-w-lg gap-6 py-10 md:py-16',
  wide: 'max-w-3xl gap-6 py-10 md:py-16',
  // As wide as the header. Its content may end with a bar at the bottom of small screens.
  full: 'max-w-7xl gap-8 pt-6 md:px-6 lg:py-10',
  // One column that fills a phone, and stays that narrow everywhere else.
  app: 'max-w-lg gap-4 pt-2 md:py-4',
};

interface PanelPageProps {
  title?: string;
  /** Single steps are narrow, lists are wide, and pages with several columns are full. */
  width?: keyof typeof widths;
  children: ReactNode;
}

/** A small page whose content depends on who is signed in. */
export function PanelPage({ title, width = 'narrow', children }: PanelPageProps) {
  return (
    <main className={cn('mx-auto flex w-full flex-1 flex-col px-4', widths[width])}>
      {title && <h1 className="text-h1">{title}</h1>}
      <Suspense
        fallback={
          <div aria-busy>
            <Skeleton className="h-96 rounded-lg" />
          </div>
        }
      >
        {children}
      </Suspense>
    </main>
  );
}
