import { Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';

export function CorrectButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations('scoring.more.items');
  return (
    <Button variant="ghost" size="lg" className="px-2" onClick={onClick}>
      <Pencil aria-hidden />
      <span className="truncate">{t('correct')}</span>
    </Button>
  );
}
