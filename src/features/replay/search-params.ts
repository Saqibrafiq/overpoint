import { createParser, createSerializer } from 'nuqs/server';
import { z } from 'zod';

const ballRefSchema = z.string().regex(/^\d{1,2}-\d{1,3}\.\d{1,2}$/);

/** The ball a link opens, such as 2-17.3. Whether the match has it is checked with the match. */
const parseAsBallRef = createParser({
  parse: (value) => ballRefSchema.safeParse(value).data ?? null,
  serialize: (value: string) => value,
});

export const replayParsers = { ball: parseAsBallRef };

export const serializeReplay = createSerializer(replayParsers);
