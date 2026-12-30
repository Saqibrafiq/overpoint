'use client';

import * as m from 'motion/react-m';
import type { ReactNode } from 'react';
import { fade, fadeUp } from './presets';

const presets = { fade, 'fade-up': fadeUp };

interface RevealProps {
  children: ReactNode;
  preset?: keyof typeof presets;
  className?: string;
}

/** Animates its content in when it first appears. */
export function Reveal({ children, preset = 'fade-up', className }: RevealProps) {
  return (
    <m.div
      variants={presets[preset]}
      initial="hidden"
      animate="visible"
      {...(className && { className })}
    >
      {children}
    </m.div>
  );
}
