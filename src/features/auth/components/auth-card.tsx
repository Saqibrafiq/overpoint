'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { Card } from '@/shared/ui/card';

interface AuthCardProps {
  icon: ReactNode;
  title: string;
  description: ReactNode;
  /** Moves the focus to the title, when this card replaces another one. */
  isUpdate?: boolean;
  children: ReactNode;
}

/** One step of signing in: what it is about, and one thing to do. */
export function AuthCard({ icon, title, description, isUpdate = false, children }: AuthCardProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (isUpdate) heading.current?.focus();
  }, [isUpdate]);

  return (
    <Card className="gap-6">
      <div className="flex flex-col gap-3">
        <span className="flex size-14 items-center justify-center rounded-md bg-accent-subtle text-fg-accent [&_svg]:size-6">
          {icon}
        </span>
        <h1 ref={heading} tabIndex={-1} className="rounded-xs text-h2 text-balance focus-ring">
          {title}
        </h1>
        <p className="text-fg-muted">{description}</p>
      </div>
      {children}
    </Card>
  );
}
