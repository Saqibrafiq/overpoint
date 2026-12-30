import { gzipSync } from 'node:zlib';
import type { MatchIndex, MatchSummary } from '@/shared/match-data/index-schema';
import type { SourceFile } from './archive';
import { processMatch, type Problem, type ProcessedMatch } from './process-match';

interface Limits {
  snapshotDate: string;
  excluded: Readonly<Record<string, string>>;
  budgets: { match: number; index: number };
}

/** Collects the results of a whole build before anything is written. */
export function createCollector({ snapshotDate, excluded, budgets }: Limits) {
  const files = new Map<string, string>();
  const summaries: MatchSummary[] = [];
  const skipped: Problem[] = [];
  const failures: string[] = [];
  const notes: string[] = [];
  const stats = { replayed: 0, official: 0, later: 0, excluded: 0, largestMatch: 0 };

  function addMatch({ match, summary, decidedBy }: ProcessedMatch) {
    const json = JSON.stringify(match);
    const size = gzipSync(json).length;
    if (size > budgets.match) failures.push(`${match.id}: ${String(size)} bytes, over budget`);
    stats.largestMatch = Math.max(stats.largestMatch, size);
    stats[decidedBy] += 1;
    files.set(match.id, json);
    summaries.push(summary);
  }

  function addProblem(problem: Problem) {
    if (problem.kind === 'invalid') skipped.push(problem);
    else if (problem.id in excluded) stats.excluded += 1;
    else failures.push(`${problem.id}: ${problem.reason}`);
  }

  function add(file: SourceFile) {
    const result = processMatch(file);
    if (!result.ok) {
      addProblem(result.error);
    } else if (result.value.match.date > snapshotDate) {
      stats.later += 1;
    } else {
      if (file.id in excluded) notes.push(`${file.id} now agrees and needs no exclusion`);
      addMatch(result.value);
    }
  }

  function finish() {
    const matches = summaries.toSorted(
      (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
    );
    const index: MatchIndex = { version: 1, snapshot: snapshotDate, matches };
    const indexJson = JSON.stringify(index);
    const indexSize = gzipSync(indexJson).length;
    const allFailures = [...failures];
    if (matches.length === 0) allFailures.push('No matches found');
    if (indexSize > budgets.index) {
      allFailures.push(`Search index: ${String(indexSize)} bytes, over budget`);
    }
    return { files, indexJson, indexSize, skipped, failures: allFailures, notes, stats };
  }

  return { add, finish };
}

export type BuildOutput = ReturnType<ReturnType<typeof createCollector>['finish']>;
