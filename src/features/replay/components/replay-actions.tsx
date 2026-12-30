'use client';

import { Keyboard, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { notify } from '@/shared/ui/feedback/notify';
import { Kbd } from '@/shared/ui/kbd';
import { serializeReplay } from '../search-params';

/** Copies a link to the current ball. */
export function ShareButton({ ball }: { ball: string | null }) {
  const t = useTranslations('replay.share');

  const share = async () => {
    const { origin, pathname } = window.location;
    try {
      await navigator.clipboard.writeText(serializeReplay(`${origin}${pathname}`, { ball }));
      notify.success(t('copied'), { description: t('copiedHint') });
    } catch {
      // The browser or the visitor does not allow it. The address bar still has the link.
      notify.error(t('failed'), { description: t('failedHint') });
    }
  };

  return (
    <Button variant="secondary" onClick={() => void share()} className="max-md:px-3">
      <Share2 aria-hidden />
      <span className="max-md:sr-only">{t('label')}</span>
    </Button>
  );
}

export function ShortcutsButton() {
  const t = useTranslations('replay.shortcuts');
  const shortcuts = [
    { keys: [t('space')], action: t('play') },
    { keys: ['←', '→'], action: t('ball') },
    { keys: [t('shift'), '←', '→'], action: t('over') },
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary" size="icon" aria-label={t('label')} className="max-md:hidden">
          <Keyboard aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t('label')}</DialogTitle>
        <DialogDescription>{t('hint')}</DialogDescription>
        <dl className="flex flex-col gap-3">
          {shortcuts.map(({ keys, action }) => (
            <div key={action} className="flex items-center justify-between gap-4 text-sm">
              <dt>{action}</dt>
              <dd className="flex gap-1.5">
                {keys.map((key) => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
