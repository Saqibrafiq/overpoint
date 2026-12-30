'use client';

import { type ReactNode, useEffect, useRef } from 'react';

interface ScreenFrameProps {
  title: string;
  subtitle?: string | undefined;
  /** A button or link on the left. */
  back?: ReactNode;
  /** On the right. */
  aside?: ReactNode;
  /** The main action, always in reach at the bottom of small screens. */
  footer?: ReactNode;
  /** Under the title: what the scorer has to know now. */
  notice?: ReactNode;
  children: ReactNode;
}

/** Every scoring screen. It fills a phone, without the header of the site. */
export function ScreenFrame({
  title,
  subtitle,
  back,
  aside,
  footer,
  notice,
  children,
}: ScreenFrameProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  // The button that led here is gone. Screen readers go on from the new title.
  useEffect(() => {
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div data-full-screen className="flex flex-1 flex-col gap-4">
      <div className="flex min-h-12 items-center gap-2">
        {back}
        <div className="min-w-0 flex-1">
          <h1
            ref={heading}
            tabIndex={-1}
            className="truncate font-sans text-base font-medium outline-none"
          >
            {title}
          </h1>
          {subtitle && <p className="truncate text-sm text-fg-muted">{subtitle}</p>}
        </div>
        {aside}
      </div>
      {notice}
      {children}
      {footer && (
        <div
          data-bottom-bar
          className="sticky bottom-0 z-30 -mx-4 mt-auto flex flex-col gap-2 border-t bg-raised p-4 md:static md:z-auto md:mx-0 md:mt-2 md:border-t-0 md:bg-transparent md:p-0"
        >
          {footer}
        </div>
      )}
    </div>
  );
}
