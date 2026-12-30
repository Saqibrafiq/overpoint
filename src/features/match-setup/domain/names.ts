import { cleanText } from '@/shared/lib/text';

/** Reads names from a pasted message: one per line, or separated by commas. Drops numbering. */
export function parseNames(text: string) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const parts = lines.length > 1 ? lines : text.split(/[,;]/);
  return parts
    .map((part) => cleanText(part.replace(/^\s*(?:\d+\s*[.):-]?|[-*•])\s*/u, '')))
    .filter(Boolean);
}
