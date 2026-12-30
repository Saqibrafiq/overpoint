import { describe, expect, it } from 'vitest';
import { err, ok } from './result';

describe('Result', () => {
  it('wraps a value or an error', () => {
    expect(ok(4)).toEqual({ ok: true, value: 4 });
    expect(err('no ball')).toEqual({ ok: false, error: 'no ball' });
  });
});
