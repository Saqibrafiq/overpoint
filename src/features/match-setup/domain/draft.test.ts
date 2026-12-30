import { describe, expect, it } from 'vitest';
import { clubRulePresets } from '@/domain/match/club-rules';
import { draft } from '../testing/setup';
import { copyDraft, toDraft, toMatch } from './draft';

const stored = {
  teamId: 'first',
  opponentName: 'Foxes',
  startsAt: new Date('2027-05-15T09:05').toISOString(),
  ground: null,
  competition: 'League',
  visibility: 'members' as const,
  rules: clubRulePresets.overs40,
  home: [{ playerId: 'ann' }, { playerId: 'bea' }, { playerId: null }],
  away: [{ opponentName: 'Sam' }, { opponentName: null }],
};

describe('a draft', () => {
  it('shows the time of this device and keeps the moment', () => {
    const { details, home, away } = toDraft(stored);
    expect(details).toMatchObject({ date: '2027-05-15', time: '09:05', ground: '' });
    expect(home).toEqual(['ann', 'bea']);
    expect(away).toEqual(['Sam', '']);
    expect(toMatch(toDraft(stored)).startsAt).toBe(stored.startsAt);
  });

  it('always has a full opposition, and never more players than the rules allow', () => {
    const rules = { ...draft.rules, playersPerSide: 6 };
    const match = toMatch({ ...draft, rules });
    expect(match.home).toEqual(draft.home.slice(0, 6));
    expect(match.away).toEqual(['H. Brandt', 'O. Keane', 'M. Sato', '', '', '']);
  });

  it('copies team, rules and available players, but not the opponent and the day', () => {
    const copy = copyDraft(stored, { teams: [{ id: 'first' }], players: [{ id: 'bea' }] });
    expect(copy).toMatchObject({
      details: {
        teamId: 'first',
        opponentName: '',
        date: '',
        time: '09:05',
        competition: 'League',
      },
      rules: clubRulePresets.overs40,
      home: ['bea'],
      away: [],
    });
  });

  it('uses another team when the copied one is archived', () => {
    const teamOf = (teams: { id: string }[]) =>
      copyDraft(stored, { teams, players: [] }).details.teamId;
    expect(teamOf([{ id: 'second' }])).toBe('second');
    expect(teamOf([])).toBe('');
  });
});
