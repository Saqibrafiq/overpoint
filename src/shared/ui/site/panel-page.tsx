import { type ReactNode, Suspense } from 'react';
import { cn } from '@/shared/lib/cn';
import { Skeleton } from '../skeleton';

interface PanelPageProps {
  title?: string;
  /** Single steps are narrow, pages with lists are wide. */
  isWide?: boolean;
  children: ReactNode;
}

/** A small page whose content depends on who is signed in. */
export function PanelPage({ title, isWide = false, children }: PanelPageProps) {
  return (
    <main
      className={cn(
        'mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-10 md:py-16',
        isWide ? 'max-w-3xl' : 'max-w-lg',
      )}
    >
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
