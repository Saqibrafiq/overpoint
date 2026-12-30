/** Control characters, and marks that change the direction of the text around them. */
const invisible = /[\p{Cc}\u202A-\u202E\u2066-\u2069]+/gu;

/** Tidies text that people typed: one line, single spaces, nothing invisible. */
export function cleanText(text: string) {
  return text.normalize('NFC').replace(invisible, ' ').replace(/\s+/g, ' ').trim();
}
