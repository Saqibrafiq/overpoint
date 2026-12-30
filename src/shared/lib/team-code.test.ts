import { expect, it } from 'vitest';
import { teamCode } from './team-code';

it.each([
  ['India', 'IND'],
  ['New Zealand', 'NZ'],
  ['Royal Challengers Bengaluru', 'RCB'],
  ['United States of America', 'USA'],
  ['Turks and Caicos Islands', 'TCI'],
  ['Côte d’Ivoire', 'CDI'],
  ['Papua New Guinea A Team', 'PNG'],
])('%s is %s', (name, code) => {
  expect(teamCode(name)).toBe(code);
});
