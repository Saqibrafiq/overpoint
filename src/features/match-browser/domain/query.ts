export const formats = ['T20', 'ODI'] as const;
export const genders = ['female', 'male'] as const;
export const results = ['close', 'chase', 'runs', 'wickets', 'tie', 'none'] as const;
export const sortOrders = ['newest', 'closest'] as const;

export const pageSize = 20;
export const maxPages = 25;
export const maxSearchLength = 80;

/** What the visitor is looking for. Null means any. */
export interface MatchQuery {
  q: string | null;
  format: (typeof formats)[number] | null;
  competition: string | null;
  season: string | null;
  gender: (typeof genders)[number] | null;
  result: (typeof results)[number] | null;
  sort: (typeof sortOrders)[number];
  /** How many pages of the list are open. */
  pages: number;
}

export const emptyQuery: MatchQuery = {
  q: null,
  format: null,
  competition: null,
  season: null,
  gender: null,
  result: null,
  sort: 'newest',
  pages: 1,
};
