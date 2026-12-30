const smallWords = new Set(['of', 'and', 'the']);

/** The usual short form of a team: IND for India, NZ for New Zealand, RCB for a longer name. */
export function teamCode(name: string) {
  const plain = name.normalize('NFD').replace(/\p{M}/gu, '');
  const words = plain.split(/[\s’'-]+/).filter((word) => word && !smallWords.has(word));
  const letters = words.length > 1 ? words.map((word) => word.charAt(0)).join('') : plain;
  return letters.slice(0, 3).toUpperCase();
}
