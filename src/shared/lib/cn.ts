import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    // Without these names, a size such as text-h1 would be mistaken for a colour.
    theme: { text: ['monogram', 'display', 'h1', 'h2', 'h3', 'h4', 'score', 'mono-lg', 'mono-sm'] },
    classGroups: {
      'font-size': ['text-overline'],
      shadow: ['shadow-low', 'shadow-raised', 'shadow-glow'],
    },
  },
});

/** Joins class names; later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
