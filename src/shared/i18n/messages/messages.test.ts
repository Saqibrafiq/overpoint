import { describe, expect, it } from 'vitest';
import { messages } from '.';

/** Lists every message as "path {placeholders}", so missing keys and changed placeholders both show up. */
function describeMessages(value: object, path = ''): string[] {
  return Object.entries(value).flatMap(([key, child]: [string, unknown]) => {
    const childPath = `${path}${key}`;
    if (typeof child === 'object' && child !== null)
      return describeMessages(child, `${childPath}.`);

    expect(child, childPath).toEqual(expect.stringMatching(/\S/));
    const placeholders = String(child).match(/\{\s*\w+/g) ?? [];
    return `${childPath} ${[...new Set(placeholders)].sort().join(' ')}`;
  });
}

describe('messages', () => {
  it('has the same keys and placeholders in German and English', () => {
    expect(describeMessages(messages.de).sort()).toEqual(describeMessages(messages.en).sort());
  });
});
