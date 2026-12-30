/** Makes text comparable: no case, accents or apostrophes. */
export function normaliseText(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\p{M}'’]/gu, '')
    .toLowerCase()
    .trim();
}
