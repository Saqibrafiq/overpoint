import { z } from 'zod';
import { cleanText } from './text';

/** Names, grounds and other free text. It is only ever data: never markup, never instructions. */
export const requiredText = (maxLength: number) =>
  z.string().transform(cleanText).pipe(z.string().min(1).max(maxLength));

/** An empty field in a form means "not known". */
export const optionalText = (maxLength: number) =>
  z
    .string()
    .nullable()
    .transform((text) => (text?.trim() ? text : null))
    .pipe(requiredText(maxLength).nullable());

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const idSchema = z.uuid();

/** What someone may do in a club, from the strongest role to the weakest. */
export const roleSchema = z.enum(['admin', 'scorer', 'member']);
export const visibilitySchema = z.enum(['public', 'members']);

export type Role = z.infer<typeof roleSchema>;
