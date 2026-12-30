import { z } from 'zod';
import { emailSchema } from '@/shared/lib/text';

export const signInSchema = z.object({ email: emailSchema });
export const linkTokenSchema = z.string().regex(/^[\w-]{20,128}$/);
