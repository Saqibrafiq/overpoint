'use client';

import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { SelectField } from '@/shared/ui/select-field';
import { roleSchema } from '@/shared/lib/schemas';

/** Each role with what it may do. */
export function RoleField(props: Omit<ComponentProps<'select'>, 'children'>) {
  const t = useTranslations('club.roles');
  return (
    <SelectField
      label={t('label')}
      options={roleSchema.options.map((role) => ({ value: role, label: t(`choices.${role}`) }))}
      {...props}
    />
  );
}
