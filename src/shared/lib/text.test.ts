import { describe, expect, it } from 'vitest';
import { cleanText, requiredText } from './text';

describe('cleanText', () => {
  it.each([
    ['  1st   XI ', '1st XI'],
    ['Priya\n\tSharma', 'Priya Sharma'],
    ['abc\u202Edef', 'abc def'],
    ['Mu\u0308ller', 'Müller'],
    ['<b>Bold</b>', '<b>Bold</b>'],
  ])('turns %j into %j', (typed, clean) => {
    expect(cleanText(typed)).toBe(clean);
  });
});

describe('requiredText', () => {
  it('measures the text after cleaning it', () => {
    expect(requiredText(3).parse('  a  b  ')).toBe('a b');
    expect(requiredText(3).safeParse('abcd').success).toBe(false);
    expect(requiredText(3).safeParse(' \n ').success).toBe(false);
  });
});
