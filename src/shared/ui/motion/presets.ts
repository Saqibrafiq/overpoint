import type { Transition, Variants } from 'motion/react';

/** Keep in step with the motion tokens in src/app/globals.css. */
const standard: Transition = { duration: 0.15, ease: [0.2, 0, 0, 1] };
const entrance: Transition = { duration: 0.3, ease: [0.16, 1, 0.3, 1] };

export const fade: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: standard },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: entrance },
};
