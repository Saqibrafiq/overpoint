import { type ReactNode, Suspense } from 'react';
import { cn } from '@/shared/lib/cn';
import { Skeleton } from '@/shared/ui/skeleton';

interface AuthPageProps {
  /** The account page starts at the top and is wider than the sign-in cards. */
  title?: string;
  children: ReactNode;
}

export function AuthPage({ title, children }: AuthPageProps) {
  return (
    <main
      className={cn(
        'mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-10 md:py-16',
        title ? 'max-w-3xl' : 'max-w-lg',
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
