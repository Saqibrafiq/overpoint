import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatePanel } from './state-panel';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  headingLevel?: 'h1' | 'h2' | 'h3';
}

/** Nothing to show yet, with a next step. */
export function EmptyState({ icon = <Search aria-hidden />, ...props }: EmptyStateProps) {
  return <StatePanel icon={icon} {...props} />;
}
