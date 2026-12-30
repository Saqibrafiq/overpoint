'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { useOnline } from '@/shared/lib/use-online';
import { notify } from './notify';

/** Tells visitors when the connection drops and when it returns. Rendered once, in the layout. */
export function OfflineNotice() {
  const t = useTranslations('feedback');
  const online = useOnline();
  const wasOffline = useRef(false);

  useEffect(() => {
    // The scoring screens say it themselves, and a toast would cover their buttons.
    if (document.querySelector('[data-full-screen]')) return;
    if (!online) {
      wasOffline.current = true;
      notify.offline(t('offline.title'), { description: t('offline.description') });
    } else if (wasOffline.current) {
      wasOffline.current = false;
      notify.success(t('online.title'));
    }
  }, [online, t]);

  return null;
}
