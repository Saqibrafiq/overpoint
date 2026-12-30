import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';
import { Card, CardTitle } from '@/shared/ui/card';
import type { Role } from '@/shared/lib/schemas';

/** The user's clubs, on their account page. */
export function MyClubs({
  clubs,
}: {
  clubs: { role: Role; club: { id: string; name: string } }[];
}) {
  const t = useTranslations('club');

  return (
    <Card>
      <CardTitle>{t('mine.title')}</CardTitle>
      {clubs.length === 0 ? (
        <p className="text-sm text-fg-muted">{t('mine.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {clubs.map(({ role, club }) => (
            <li key={club.id}>
              <Link
                href={`/club/${club.id}`}
                className="flex items-center gap-3 rounded-sm border bg-subtle px-4 py-3 focus-ring transition-colors hover:bg-hover"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium break-words">{club.name}</span>
                  <span className="text-sm text-fg-muted">{t(`roles.names.${role}`)}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-fg-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
