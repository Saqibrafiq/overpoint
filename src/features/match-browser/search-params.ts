import {
  createLoader,
  createParser,
  createSerializer,
  parseAsInteger,
  parseAsStringLiteral,
  type inferParserType,
} from 'nuqs/server';
import { z } from 'zod';
import {
  formats,
  genders,
  maxPages,
  maxSearchLength,
  results,
  sortOrders,
  type MatchQuery,
} from './domain/query';

const textSchema = z.string().trim().min(1).max(maxSearchLength);

/** Ignores empty and overlong values instead of failing. */
const parseAsText = createParser({
  parse: (value) => textSchema.safeParse(value).data ?? null,
  serialize: (value: string) => value,
});

const parseAsPages = createParser({
  parse: (value) =>
    z.int().min(1).max(maxPages).safeParse(parseAsInteger.parse(value)).data ?? null,
  serialize: String,
});

export const matchQueryParsers = {
  q: parseAsText,
  format: parseAsStringLiteral(formats),
  competition: parseAsText,
  season: parseAsText,
  gender: parseAsStringLiteral(genders),
  result: parseAsStringLiteral(results),
  sort: parseAsStringLiteral(sortOrders).withDefault('newest'),
  pages: parseAsPages.withDefault(1),
};

export const loadMatchQuery: (
  input: Promise<Record<string, string | string[] | undefined>>,
) => Promise<MatchQuery & inferParserType<typeof matchQueryParsers>> =
  createLoader(matchQueryParsers);

export const serializeMatchQuery = createSerializer(matchQueryParsers);
