import { err, ok, type Result } from '@/domain/result';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { matchFileSchema, type MatchFile } from '@/shared/match-data/schema';
import type { SourceFile } from './archive';
import { convertMatch } from './convert';
import { reconcile, type Reconciliation } from './reconcile';
import { sourceMatchSchema } from './schemas';
import { summariseMatch } from './summary';

export interface ProcessedMatch {
  match: MatchFile;
  summary: MatchSummary;
  decidedBy: Reconciliation['decidedBy'];
}

export interface Problem {
  id: string;
  /** Invalid files are skipped. A mismatch means that the replay would show a wrong result. */
  kind: 'invalid' | 'mismatch';
  reason: string;
}

function parseSource(content: string) {
  try {
    const parsed = sourceMatchSchema.safeParse(JSON.parse(content));
    if (parsed.success) return ok(parsed.data);
    const [issue] = parsed.error.issues;
    return err(`${issue?.path.join('.') ?? ''}: ${issue?.message ?? ''}`);
  } catch {
    return err('Not valid JSON');
  }
}

/** Turns one source file into a checked match file and its entry in the search index. */
export function processMatch({ id, content }: SourceFile): Result<ProcessedMatch, Problem> {
  const source = parseSource(content);
  if (!source.ok) return err({ id, kind: 'invalid', reason: source.error });

  const match = matchFileSchema.parse(convertMatch(id, source.value));
  const reconciled = reconcile(match);
  if (!reconciled.ok) return err({ id, kind: 'mismatch', reason: reconciled.error });

  const { decidedBy, innings } = reconciled.value;
  return ok({ match, summary: summariseMatch(match, innings), decidedBy });
}
