import { expect, it } from 'vitest';
import { z } from 'zod';
import { createUlid } from './ulid';

it('makes valid ids that differ', () => {
  const ids = Array.from({ length: 1000 }, () => createUlid());
  expect(new Set(ids).size).toBe(1000);
  expect(ids.every((id) => z.ulid().safeParse(id).success)).toBe(true);
});

it('sorts by time', () => {
  const times = [1, 31, 32, 1_800_000_000_000, 1_800_000_000_001];
  const ids = times.map((time) => createUlid(time));
  expect(ids.toSorted()).toEqual(ids);
  // The time from the ULID specification.
  expect(createUlid(1_469_918_176_385)).toMatch(/^01ARYZ6S41/);
});
