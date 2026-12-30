'use client';

import { Check, Info, TriangleAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Toaster as Sonner } from 'sonner';
import { cn } from '@/shared/lib/cn';

const iconTile = 'size-9 shrink-0 rounded-sm p-2';

/** Shows toasts one at a time, bottom right. Rules: src/design/90-states. */
export function Toaster() {
  const t = useTranslations('common');

  return (
    <Sonner
      containerAriaLabel={t('notifications')}
      position="bottom-right"
      visibleToasts={1}
      duration={5000}
      offset={24}
      mobileOffset={16}
      closeButton
      icons={{
        success: (
          <Check aria-hidden className={cn(iconTile, 'bg-success-subtle text-fg-success')} />
        ),
        info: <Info aria-hidden className={cn(iconTile, 'bg-subtle text-fg')} />,
        error: (
          <TriangleAlert aria-hidden className={cn(iconTile, 'bg-danger-subtle text-fg-danger')} />
        ),
        close: <X aria-hidden className="size-4" />,
      }}
      toastOptions={{
        closeButtonAriaLabel: t('actions.close'),
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-3 rounded-md border bg-raised p-4 font-sans text-fg shadow-raised focus-ring md:w-96',
          content: 'flex-1',
          title: 'text-sm font-medium',
          description: 'text-xs text-fg-muted',
          actionButton: 'h-8 rounded-sm px-3 text-sm font-medium hover:bg-hover focus-ring',
          closeButton:
            'order-last flex size-8 shrink-0 items-center justify-center rounded-sm hover:bg-hover focus-ring',
        },
      }}
    />
  );
}
