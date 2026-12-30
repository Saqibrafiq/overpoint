import { Check, Clock, CloudOff, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import type { SyncStatus as Status } from '../sync/sync-runner';

/** Always visible while scoring (FR-OF-05). */
export function SyncChip({ sync }: { sync: Status }) {
  const t = useTranslations('scoring.sync');
  if (sync.state === 'saved') {
    return (
      <Badge tone="success" className="rounded-full px-3">
        <Check aria-hidden />
        {t('saved')}
      </Badge>
    );
  }
  if (sync.state === 'waiting') {
    return (
      <Badge tone="team-b" className="rounded-full px-3">
        <Clock aria-hidden />
        {t('waiting', { count: sync.unsent })}
      </Badge>
    );
  }
  return (
    <Badge tone="danger" className="rounded-full px-3">
      <CloudOff aria-hidden />
      {t('problem')}
    </Badge>
  );
}

interface NoticeProps {
  sync: Status;
  isOnline: boolean;
  onRetry: () => void;
}

/** Explains why balls are still waiting, and that they are safe. */
export function SyncNotice({ sync, isOnline, onRetry }: NoticeProps) {
  const t = useTranslations('scoring.sync');
  const errors = useTranslations('errors.messages');

  if (sync.state === 'problem') {
    const isSignedOut = sync.error.kind === 'unauthorized' || sync.error.kind === 'forbidden';
    return (
      <div className="flex items-center gap-3 rounded-sm bg-danger-subtle px-3 py-2">
        <TriangleAlert aria-hidden className="size-5 shrink-0 text-fg-danger" />
        <p className="flex-1 text-sm">
          {t('problemText', { count: sync.unsent })} {isSignedOut && errors(sync.error.messageKey)}
        </p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('retry')}
        </Button>
      </div>
    );
  }
  if (isOnline || sync.state !== 'waiting') return null;
  return (
    <div className="flex items-center gap-3 rounded-sm bg-team-b-subtle px-3 py-2">
      <Clock aria-hidden className="size-5 shrink-0 text-fg-team-b" />
      <p className="flex-1 text-sm">{t('offline', { count: sync.unsent })}</p>
    </div>
  );
}
