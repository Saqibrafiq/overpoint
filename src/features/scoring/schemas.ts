import { z } from 'zod';
import { idSchema } from '@/shared/lib/schemas';
import { matchEventSchema } from '@/shared/match-events/schema';

/** How many events go to the server at once. */
export const batchSize = 50;

/** An event as it travels between phone and server, with the time it was recorded. */
const recordedEventSchema = z.object({
  event: matchEventSchema,
  recordedAt: z.iso.datetime({ offset: true }),
});

export const storeRequestSchema = z.object({
  /** Made by the phone the first time it scores. */
  deviceId: idSchema,
  events: z.array(recordedEventSchema).min(1).max(batchSize),
});

export const storeAnswerSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('stored') }),
  /** Another device scores this match now. */
  z.object({ status: z.literal('lock-lost') }),
  /** The server needs this event first. */
  z.object({ status: z.literal('out-of-order'), expected: z.int().positive() }),
]);

/** A match as the server has it. */
export const matchLogSchema = z.object({
  /** The device that scores, if there is one. */
  lockedBy: z.string().nullable(),
  events: z.array(recordedEventSchema),
});

export const lockRequestSchema = z.object({
  deviceId: idSchema,
  /** The last event that the device has from the server, or zero. */
  lastSequence: z.int().nonnegative(),
});

/** "behind" means that the device has to load newer events first. */
export const lockAnswerSchema = z.object({ status: z.enum(['taken', 'behind']) });

export type RecordedEvent = z.infer<typeof recordedEventSchema>;
export type MatchLog = z.infer<typeof matchLogSchema>;
export type StoreRequest = z.infer<typeof storeRequestSchema>;
export type StoreAnswer = z.infer<typeof storeAnswerSchema>;
export type LockRequest = z.infer<typeof lockRequestSchema>;
export type LockAnswer = z.infer<typeof lockAnswerSchema>;
