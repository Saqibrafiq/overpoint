import { describe, expect, it } from 'vitest';
import { matchIndexSchema } from '@/shared/match-data/index-schema';
import { createCollector } from './collect';
import { innings, sourceMatch } from './testing/source';

const limits = {
  snapshotDate: '2026-06-01',
  excluded: {},
  budgets: { match: 3_000, index: 3_000 },
};
const reds = innings('Reds', [6]);

function file(id: string, date = '2026-05-01', outcome: object = { result: 'no result' }) {
  const source = sourceMatch({ outcome, innings: [reds] });
  source.info.dates = [date];
  return { id, content: JSON.stringify(source) };
}
const contradictory = (id: string) => file(id, '2026-05-01', { result: 'tie' });

function collect(files: ReturnType<typeof file>[], options: Partial<typeof limits> = {}) {
  const collector = createCollector({ ...limits, ...options });
  files.forEach(collector.add);
  return collector.finish();
}

describe('createCollector', () => {
  it('lists matches from new to old in a valid index', () => {
    const { indexJson, files, failures } = collect([file('1', '2026-04-01'), file('3'), file('2')]);
    const index = matchIndexSchema.parse(JSON.parse(indexJson));
    expect(index.matches.map(({ id }) => id)).toEqual(['2', '3', '1']);
    expect([...files.keys()]).toEqual(['1', '3', '2']);
    expect(failures).toEqual([]);
  });

  it('ignores matches after the snapshot', () => {
    const { files, stats } = collect([file('1'), file('2', '2026-06-02')]);
    expect(files.size).toBe(1);
    expect(stats.later).toBe(1);
  });

  it('skips invalid files without failing', () => {
    const { skipped, failures } = collect([file('1'), { id: '2', content: 'x' }]);
    expect(skipped).toEqual([{ id: '2', kind: 'invalid', reason: 'Not valid JSON' }]);
    expect(failures).toEqual([]);
  });

  it('fails on any mismatch', () => {
    const { failures } = collect([file('1'), contradictory('2')]);
    expect(failures).toEqual(['2: replayed "undecided", recorded "tie none"']);
  });

  it('leaves out known contradictions', () => {
    const { failures, files, stats } = collect([file('1'), contradictory('2')], {
      excluded: { '2': 'Known' },
    });
    expect(failures).toEqual([]);
    expect(files.has('2')).toBe(false);
    expect(stats.excluded).toBe(1);
  });

  it('says when an excluded match has been corrected', () => {
    const { notes, files } = collect([file('1')], { excluded: { '1': 'Known' } });
    expect(notes).toEqual(['1 now agrees and needs no exclusion']);
    expect(files.has('1')).toBe(true);
  });

  it('fails if a file is over its size budget', () => {
    const { failures } = collect([file('1')], { budgets: { match: 10, index: 10 } });
    expect(failures).toEqual([
      expect.stringContaining('1: '),
      expect.stringContaining('Search index: '),
    ]);
  });

  it('fails if there are no matches at all', () => {
    expect(collect([]).failures).toEqual(['No matches found']);
  });
});
