import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

interface MessageProps {
  icon: ReactNode;
  tone?: 'accent' | 'warning';
  title: string;
  description: string;
  children?: ReactNode;
}

export function Message({ icon, tone = 'accent', title, description, children }: MessageProps) {
  return (
    <>
      <div className="flex flex-col items-center gap-3 pt-8 text-center">
        <span
          className={cn(
            'flex size-14 items-center justify-center rounded-md [&_svg]:size-6',
            tone === 'accent'
              ? 'bg-accent-subtle text-fg-accent'
              : 'bg-team-b-subtle text-fg-team-b',
          )}
        >
          {icon}
        </span>
        <h2 className="text-h2 text-balance break-words">{title}</h2>
        <p className="text-fg-muted">{description}</p>
      </div>
      {children}
    </>
  );
}

export const boxStyle = 'flex flex-col gap-3 rounded-md border bg-surface p-4';

export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="min-w-0 truncate text-fg-muted">{label}</dt>
      <dd className="shrink-0 font-mono">{value}</dd>
    </div>
  );
}
