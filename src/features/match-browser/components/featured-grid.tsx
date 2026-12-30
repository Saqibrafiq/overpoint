import type { MatchSummary } from '@/shared/match-data/index-schema';
import type { FeaturedTag } from '../domain/featured';
import { MatchCard } from './match-card';

interface FeaturedGridProps {
  featured: readonly { match: MatchSummary; tag: FeaturedTag }[];
}

export function FeaturedGrid({ featured }: FeaturedGridProps) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
      {featured.map(({ match, tag }) => (
        <li key={match.id}>
          <MatchCard match={match} tag={tag} />
        </li>
      ))}
    </ul>
  );
}
