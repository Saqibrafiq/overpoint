import { reportError } from '@/shared/lib/report';
import type { MatchQuery } from '../domain/query';
import { loadMatchQuery } from '../search-params';
import { getMatches } from '../server/queries';
import { ListError } from './list-error';
import { MatchList } from './match-list';

async function tryGetMatches(query: MatchQuery) {
  try {
    return { data: await getMatches(query) };
  } catch (error) {
    return { reference: reportError(error, { feature: 'match-browser' }) };
  }
}

/** All matches, searched and filtered by the URL. */
export async function MatchBrowser(props: { searchParams: Parameters<typeof loadMatchQuery>[0] }) {
  const query = await loadMatchQuery(props.searchParams);
  const { data, reference } = await tryGetMatches(query);
  return data ? <MatchList {...data} pages={query.pages} /> : <ListError reference={reference} />;
}
