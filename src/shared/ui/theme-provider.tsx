'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ReactNode } from 'react';

/** Follows the system theme until the visitor picks one; the choice is applied before first paint. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
