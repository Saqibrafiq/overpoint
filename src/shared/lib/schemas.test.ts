import { describe, expect, it } from 'vitest';
import { requiredText } from './schemas';

describe('requiredText', () => {
  it('measures the text after cleaning it', () => {
    expect(requiredText(3).parse('  a  b  ')).toBe('a b');
    expect(requiredText(3).safeParse('abcd').success).toBe(false);
    expect(requiredText(3).safeParse(' \n ').success).toBe(false);
  });
});
