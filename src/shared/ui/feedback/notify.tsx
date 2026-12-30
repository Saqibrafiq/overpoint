import { Globe, Zap } from 'lucide-react';
import { type ExternalToast, toast } from 'sonner';

interface NotifyOptions {
  description?: string;
  action?: { label: string; onClick: () => void };
}

const untilDismissed = { duration: Infinity };
let current: string | number | undefined;

/** Toasts show one at a time: a new one replaces the old one. */
function replace(show: () => string | number) {
  toast.dismiss(current);
  current = show();
}

function withTile(Icon: typeof Globe, tone: string): ExternalToast {
  return { icon: <Icon aria-hidden className={`size-9 shrink-0 rounded-sm p-2 ${tone}`} /> };
}

/**
 * Short feedback about an action. Success and info close after 5 seconds; the others stay until
 * dismissed. A toast is never the only place where an error is shown.
 */
export const notify = {
  success: (title: string, options?: NotifyOptions) => {
    replace(() => toast.success(title, options));
  },
  info: (title: string, options?: NotifyOptions) => {
    replace(() => toast.info(title, options));
  },
  error: (title: string, options?: NotifyOptions) => {
    replace(() => toast.error(title, { ...options, ...untilDismissed }));
  },
  offline: (title: string, options?: NotifyOptions) => {
    const tile = withTile(Globe, 'bg-team-b-subtle text-fg-team-b');
    replace(() => toast(title, { ...options, ...untilDismissed, ...tile }));
  },
  update: (title: string, options?: NotifyOptions) => {
    const tile = withTile(Zap, 'bg-accent-subtle text-fg-accent');
    replace(() => toast(title, { ...options, ...untilDismissed, ...tile }));
  },
};
