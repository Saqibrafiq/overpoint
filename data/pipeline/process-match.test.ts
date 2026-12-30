import { describe, expect, it } from 'vitest';
import { processMatch } from './process-match';
import { ball, innings, over, sourceMatch } from './testing/source';

type Source = ReturnType<typeof sourceMatch>;

const run = (source: Source) => processMatch({ id: '1', content: JSON.stringify(source) });

function processed(source: Source) {
  const result = run(source);
  if (!result.ok) throw new Error(result.error.reason);
  return result.value;
}

const tenRuns = innings('Reds', [...over(6), ...over(4)]);
const win = (winner: string, by: object, method?: string) => ({
  winner,
  by,
  ...(method && { method }),
});
const wicket = (player: string, kind = 'bowled') =>
  ball(0, { batter: player, wickets: [{ kind: kind as 'bowled', player_out: player }] });

describe('completed matches', () => {
  it('converts a win by runs into a compact file and a summary', () => {
    const { match, summary, decidedBy } = processed(
      sourceMatch({
        outcome: win('Reds', { runs: 7 }),
        innings: [tenRuns, innings('Blues', [...over(1), ...over(2)])],
      }),
    );
    expect(decidedBy).toBe('replayed');
    expect(match).toMatchObject({
      season: '2026',
      competition: 'Friendly Cup',
      players: ['Ann', 'Bea', 'Cat'],
      outcome: { type: 'win', winner: 0, by: 'runs', margin: 7 },
    });
    expect(match.innings[0]).toMatchObject({ team: 0, maxOvers: 2 });
    expect(match.innings[0]?.balls[0]).toEqual([0, 1, 2, 6]);
    expect(match.innings[1]).toMatchObject({ team: 1, target: 11 });
    expect(summary.scores).toEqual([
      { team: 0, runs: 10, wickets: 0, overs: '2' },
      { team: 1, runs: 3, wickets: 0, overs: '2' },
    ]);
  });

  it('works out a target that the source leaves out', () => {
    const { decidedBy, summary } = processed(
      sourceMatch({
        outcome: win('Blues', { wickets: 10 }),
        innings: [tenRuns, innings('Blues', [6, 5])],
      }),
    );
    expect(decidedBy).toBe('replayed');
    expect(summary.scores[1]?.overs).toBe('0.2');
  });

  it('ignores a wrong target if rain played no part', () => {
    const blues = innings('Blues', [6, 5], { target: { runs: 14, overs: 2 } });
    const { match } = processed(
      sourceMatch({ outcome: win('Blues', { wickets: 10 }), innings: [tenRuns, blues] }),
    );
    expect(match.innings[1]?.target).toBe(11);
  });

  it('keeps extras, dismissals, fielders and all-run fours', () => {
    const special = [
      ball(0, { extras: { wides: 1 } }),
      ball(0, { extras: { noballs: 1 } }),
      ball(0, { extras: { legbyes: 2 } }),
      ball(4, { runs: { batter: 4, extras: 0, total: 4, non_boundary: true } }),
      ball(0, {
        wickets: [{ kind: 'caught', player_out: 'Ann', fielders: [{ name: 'Dee' }, {}] }],
      }),
    ];
    const { match } = processed(
      sourceMatch({ outcome: { result: 'no result' }, innings: [innings('Reds', special)] }),
    );
    expect(match.innings[0]?.balls.map((item) => item[4])).toEqual([
      { extras: { wides: 1 } },
      { extras: { noBalls: 1 } },
      { extras: { legByes: 2 } },
      { nonBoundary: true },
      { dismissals: [{ kind: 'caught', out: 0, fielders: [3] }] },
    ]);
  });

  it('counts penalty runs and overs with a miscounted number of balls', () => {
    const blues = innings('Blues', [], {
      overs: [
        { over: 0, deliveries: [1, 0, 0, 0, 0].map((runs) => ball(runs)) },
        { over: 1, deliveries: over(1).map((runs) => ball(runs)) },
      ],
      miscounted_overs: { '0': { balls: '5' } },
      penalty_runs: { pre: 2, post: 1 },
    });
    const { summary } = processed(
      sourceMatch({ outcome: win('Reds', { runs: 5 }), innings: [tenRuns, blues] }),
    );
    expect(summary.scores[1]).toMatchObject({ runs: 5, overs: '2' });
  });
});

describe('innings that stop early', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const chase = (balls: ReturnType<typeof ball>[], details = {}) =>
    sourceMatch({
      overs: 20,
      outcome: win('Reds', { runs: 10 }),
      innings: [
        innings(
          'Reds',
          Array.from({ length: 20 }, () => over(0))
            .flat()
            .with(0, 6)
            .with(1, 4),
        ),
        innings('Blues', balls, details),
      ],
    });

  it('is all out when absent and retired batters leave nobody to come in', () => {
    const balls = [...names.map((name) => wicket(name)), wicket('I', 'retired hurt')];
    const { match, decidedBy } = processed(chase(balls, { absent_hurt: ['J'] }));
    expect(match.innings[1]?.closed).toBe('all-out');
    expect(decidedBy).toBe('replayed');
  });

  it('still has batters left if only a few are missing', () => {
    expect(run(chase(names.map((name) => wicket(name))))).toMatchObject({
      ok: false,
      error: { kind: 'mismatch' },
    });
  });

  it('records play that ended without a result', () => {
    const { match } = processed(
      sourceMatch({ outcome: { result: 'no result' }, innings: [innings('Reds', [1, 2])] }),
    );
    expect(match.innings[0]?.closed).toBe('ended-early');
    expect(match.outcome).toEqual({ type: 'no-result' });
  });
});

describe('rain', () => {
  it('uses the shortened overs and the adjusted target of a full chase', () => {
    const blues = innings('Blues', over(3), { target: { runs: 8, overs: 1 } });
    const { match, decidedBy } = processed(
      sourceMatch({ outcome: win('Reds', { runs: 4 }, 'D/L'), innings: [tenRuns, blues] }),
    );
    expect(match.innings[1]).toMatchObject({ target: 8, maxOvers: 1 });
    expect(decidedBy).toBe('replayed');
  });

  it('compares a stopped chase with the par score', () => {
    const blues = innings('Blues', [3, 1, 1], { target: { runs: 4, overs: 0.3 } });
    const { match, decidedBy } = processed(
      sourceMatch({ outcome: win('Blues', { runs: 2 }, 'D/L'), innings: [tenRuns, blues] }),
    );
    expect(match.innings[1]).toMatchObject({
      target: 11,
      par: 3,
      maxOvers: 2,
      closed: 'ended-early',
    });
    expect(decidedBy).toBe('replayed');
  });

  it.each([
    ['ahead of', { runs: 2, overs: 0.3 }, win('Blues', { runs: 1 }, 'D/L')],
    ['behind', { runs: 6, overs: 0.3 }, win('Reds', { runs: 3 }, 'D/L')],
    ['level with', { runs: 3, overs: 0.3 }, { result: 'tie' as const, method: 'D/L' }],
  ])('handles a team %s par', (_, target, outcome) => {
    const blues = innings('Blues', [2, 0, 0], { target });
    expect(processed(sourceMatch({ outcome, innings: [tenRuns, blues] })).decidedBy).toBe(
      'replayed',
    );
  });

  it('leaves the target out if rain raised it without a record', () => {
    const blues = innings('Blues', [6, 6, 1], { target: { runs: 12, overs: 0.3 } });
    const { match } = processed(
      sourceMatch({ outcome: win('Blues', { runs: 2 }, 'D/L'), innings: [tenRuns, blues] }),
    );
    expect(match.innings[1]).not.toHaveProperty('target');
  });

  it('trusts the official result if the par score is unknown', () => {
    const blues = innings('Blues', [3, 1], { target: { runs: 11, overs: 2 } });
    const { decidedBy } = processed(
      sourceMatch({ outcome: win('Blues', { runs: 2 }, 'D/L'), innings: [tenRuns, blues] }),
    );
    expect(decidedBy).toBe('official');
  });
});

describe('ties and official decisions', () => {
  const levelScores = [tenRuns, innings('Blues', [...over(6), ...over(4)])];
  const superOver = (team: string, runs: number) => innings(team, over(runs), { super_over: true });

  it('settles a tie with a super over', () => {
    const { match, summary, decidedBy } = processed(
      sourceMatch({
        outcome: { result: 'tie', eliminator: 'Blues' },
        innings: [...levelScores, superOver('Blues', 5), superOver('Reds', 2)],
      }),
    );
    expect(decidedBy).toBe('replayed');
    expect(match.innings[3]).toMatchObject({ superOver: true, maxOvers: 1, target: 6 });
    expect(match.outcome).toEqual({ type: 'tie', winner: 1, tiebreak: 'super-over' });
    expect(summary.scores).toHaveLength(2);
  });

  it.each([
    ['a plain tie', { result: 'tie' as const }, 'replayed'],
    ['a bowl-out', { result: 'tie' as const, bowl_out: 'Reds' }, 'official'],
    ['an awarded match', { winner: 'Reds', method: 'Awarded' }, 'official'],
  ])('accepts %s', (_, outcome, decidedBy) => {
    expect(processed(sourceMatch({ outcome, innings: levelScores })).decidedBy).toBe(decidedBy);
  });

  it('rejects a super over that the other team won', () => {
    const source = sourceMatch({
      outcome: { result: 'tie', eliminator: 'Reds' },
      innings: [...levelScores, superOver('Blues', 5), superOver('Reds', 2)],
    });
    expect(run(source)).toMatchObject({ ok: false, error: { kind: 'mismatch' } });
  });
});

describe('problems', () => {
  const chase = innings('Blues', [...over(1), ...over(2)]);

  it.each([
    ['margin', win('Reds', { runs: 6 })],
    ['winner', win('Blues', { runs: 7 })],
    ['kind of result', { result: 'tie' as const }],
  ])('reports a wrong %s', (_, outcome) => {
    expect(run(sourceMatch({ outcome, innings: [tenRuns, chase] }))).toMatchObject({
      ok: false,
      error: { id: '1', kind: 'mismatch' },
    });
  });

  it('names the ball that cannot be replayed', () => {
    const tooMany = innings('Blues', [6, 6, 1]);
    expect(
      run(sourceMatch({ outcome: win('Blues', { wickets: 10 }), innings: [tenRuns, tooMany] })),
    ).toMatchObject({ error: { reason: 'innings 2, ball 3: innings-complete' } });
  });

  it.each([
    ['broken JSON', '{', 'Not valid JSON'],
    ['an unknown format', '{"meta":{"data_version":"2.0.0"}}', /^meta\.data_version: /],
  ])('reports %s as invalid', (_, content, reason) => {
    expect(processMatch({ id: '1', content })).toMatchObject({
      ok: false,
      error: { kind: 'invalid', reason: expect.stringMatching(reason) as string },
    });
  });

  it('refuses teams that are not in the match', () => {
    const source = sourceMatch({ outcome: { winner: 'Greens' }, innings: [] });
    expect(() => run(source)).toThrow('Unknown team: Greens');
  });
});
