import { describe, expect, it } from 'vitest';
import { cleanText } from './text';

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
