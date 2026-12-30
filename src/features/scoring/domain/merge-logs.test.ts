import { expect, it } from 'vitest';
import { recorded } from '../testing/events';
import { mergeLogs } from './merge-logs';

const [a, b, c] = [1, 2, 3].map((sequence) => recorded(sequence)) as [
  ReturnType<typeof recorded>,
  ReturnType<typeof recorded>,
  ReturnType<typeof recorded>,
];
const other = recorded(2);

it.each([
  { name: 'a new phone', local: [], server: [a, b], expected: { missing: [a, b] } },
  {
    name: 'a phone that is up to date',
    local: [a, b],
    server: [a, b],
    expected: { shared: [a, b] },
  },
  {
    name: 'a phone that is behind',
    local: [a],
    server: [a, b, c],
    expected: { shared: [a], missing: [b, c] },
  },
  {
    name: 'a phone with new balls',
    local: [a, b, c],
    server: [a],
    expected: { shared: [a], unsent: [b, c] },
  },
  {
    name: 'a phone that scored before the server knew',
    local: [a, b],
    server: [],
    expected: { unsent: [a, b] },
  },
  {
    name: 'a phone that scored on after another one took over',
    local: [a, b, c],
    server: [a, other],
    expected: { shared: [a], missing: [other], setAside: [b, c] },
  },
])('compares $name with the server', ({ local, server, expected }) => {
  const nothing = { shared: [], missing: [], unsent: [], setAside: [] };
  expect(mergeLogs(local, server)).toEqual({ ...nothing, ...expected });
});
