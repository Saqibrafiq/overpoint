import { z } from 'zod';
import { emailSchema, requiredText } from '@/shared/lib/text';

/** An empty field in a form means "not known". */
const optionalText = (maxLength: number) =>
  z
    .string()
    .nullable()
    .transform((text) => (text?.trim() ? text : null))
    .pipe(requiredText(maxLength).nullable());

export const idSchema = z.uuid();
export const roleSchema = z.enum(['admin', 'scorer', 'member']);

export const clubSchema = z.object({
  name: requiredText(80),
  shortName: requiredText(12),
  grounds: z.array(requiredText(80)).max(10),
  defaultLanguage: z.enum(['en', 'de']),
  defaultVisibility: z.enum(['public', 'members']),
});

export const teamSchema = z.object({ name: requiredText(60) });

export const playerSchema = z.object({
  displayName: requiredText(80),
  shirtNumber: z.number().int().min(0).max(999).nullable(),
  battingHand: z.enum(['right', 'left']).nullable(),
  bowlingStyle: optionalText(40),
  /** The member this player is, so that they can decide about their own name (FR-CL-05). */
  userId: idSchema.nullable(),
});

/** Overpoint is for adults only (CON-3), so nobody is added without this confirmation. */
export const newPlayerSchema = playerSchema.extend({ adultConfirmed: z.literal(true) });

export const invitationSchema = z.object({ email: emailSchema, role: roleSchema });
export const invitationTokenSchema = z.string().regex(/^[\w-]{43,72}$/);

/** The forms hold text only. These turn it into what the actions expect. */
export const clubFormSchema = clubSchema.extend({
  grounds: z
    .string()
    .transform((lines) => lines.split('\n').filter((line) => line.trim()))
    .pipe(clubSchema.shape.grounds),
});

export const playerFormSchema = playerSchema.extend({
  shirtNumber: z
    .string()
    .trim()
    .transform((digits) => (digits ? Number(digits) : null))
    .pipe(playerSchema.shape.shirtNumber),
  battingHand: z.enum(['', 'right', 'left']).transform((hand) => hand || null),
  userId: z
    .string()
    .transform((id) => id || null)
    .pipe(playerSchema.shape.userId),
  adultConfirmed: z.boolean().pipe(z.literal(true)),
});

export type ClubProfile = z.infer<typeof clubSchema>;
export type PlayerProfile = z.infer<typeof playerSchema>;
export type Invitation = z.infer<typeof invitationSchema>;
export type Role = z.infer<typeof roleSchema>;
