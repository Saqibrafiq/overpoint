import { z } from 'zod';

/** Control characters, and marks that change the direction of the text around them. */
const invisible = /[\p{Cc}\u202A-\u202E\u2066-\u2069]+/gu;

/** Tidies text that people typed: one line, single spaces, nothing invisible. */
export function cleanText(text: string) {
  return text.normalize('NFC').replace(invisible, ' ').replace(/\s+/g, ' ').trim();
}

/** Names, grounds and other free text. It is only ever data: never markup, never instructions. */
export const requiredText = (maxLength: number) =>
  z.string().transform(cleanText).pipe(z.string().min(1).max(maxLength));

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
