import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('skips falsy values and lets later classes win', () => {
    expect(cn('p-2', false, undefined, 'p-4')).toBe('p-4');
  });

  it('keeps a custom text size next to a text colour', () => {
    expect(cn('text-h1', 'text-fg-muted')).toBe('text-h1 text-fg-muted');
    expect(cn('text-h1', 'text-sm')).toBe('text-sm');
  });

  it('merges custom shadows', () => {
    expect(cn('shadow-low', 'shadow-raised')).toBe('shadow-raised');
  });
});
