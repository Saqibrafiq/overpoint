import { z } from 'zod';

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const signInSchema = z.object({ email: emailSchema });
export const linkTokenSchema = z.string().regex(/^[\w-]{20,128}$/);
