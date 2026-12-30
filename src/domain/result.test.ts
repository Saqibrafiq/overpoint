import { describe, expect, it } from 'vitest';
import { andThen, err, ok } from './result';

describe('andThen', () => {
  const half = (value: number) => (value % 2 === 0 ? ok(value / 2) : err('odd'));

  it('continues with a value and passes errors on', () => {
    expect(andThen(ok(4), half)).toEqual(ok(2));
    expect(andThen(ok(3), half)).toEqual(err('odd'));
    expect(andThen(err('missing'), half)).toEqual(err('missing'));
  });
});
