import { normaliseText } from '@/shared/lib/normalise-text';
import type { MatchSummary } from '@/shared/match-data/index-schema';

interface Word {
  word: string;
  count: number;
}

/** Every word that appears in a match, by its normalised form. */
type Vocabulary = ReadonlyMap<string, Word>;

export function createVocabulary(matches: readonly MatchSummary[]): Vocabulary {
  const vocabulary = new Map<string, Word>();
  for (const { teams, competition = '', venue, city = '' } of matches) {
    for (const word of [...teams, competition, venue, city].join(' ').split(/[\s,()&]+/)) {
      const key = normaliseText(word);
      const known = vocabulary.get(key);
      if (known) known.count += 1;
      else if (key) vocabulary.set(key, { word, count: 1 });
    }
  }
  return vocabulary;
}

/** Levenshtein distance: the letters to add, remove or replace. */
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const replace = (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      next.push(Math.min(replace, (row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1));
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

function allowedMistakes(length: number) {
  if (length < 4) return 0;
  return length < 8 ? 1 : 2;
}

/** The most similar known word, and of equally similar ones the most common. */
function closestWord(typed: string, vocabulary: Vocabulary) {
  let best: (Word & { mistakes: number }) | null = null;
  const allowed = allowedMistakes(typed.length);
  for (const [key, entry] of vocabulary) {
    if (Math.abs(key.length - typed.length) > allowed) continue;
    const mistakes = distance(typed, key);
    if (mistakes > allowed) continue;
    const isBetter =
      !best || mistakes < best.mistakes || (mistakes === best.mistakes && entry.count > best.count);
    if (isBetter) best = { ...entry, mistakes };
  }
  return best?.word ?? null;
}

/** Corrects spelling mistakes. Null if there are none, or if a word can't be corrected. */
export function suggestSearch(typed: string, vocabulary: Vocabulary) {
  const known = [...vocabulary.keys()];
  const words = typed.split(/\s+/).filter(Boolean);
  const corrected = words.map((word) => {
    const key = normaliseText(word);
    const isKnown = known.some((candidate) => candidate.includes(key));
    return isKnown ? word : closestWord(key, vocabulary);
  });
  if (corrected.includes(null)) return null;
  const suggestion = corrected.join(' ');
  return suggestion === words.join(' ') ? null : suggestion;
}
