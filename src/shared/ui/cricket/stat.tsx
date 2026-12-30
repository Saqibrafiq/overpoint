import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

interface StatProps {
  label: string;
  value: ReactNode;
  /** A second line that explains the value. */
  detail?: string;
  className?: string;
}

/** One figure with its label. Belongs in a `<dl>`. */
export function Stat({ label, value, detail, className }: StatProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-0.5', className)}>
      <dt className="text-overline text-fg-muted">{label}</dt>
      <dd className="font-mono text-mono-lg font-semibold">{value}</dd>
      {detail && <dd className="text-xs text-fg-muted">{detail}</dd>}
    </div>
  );
}
