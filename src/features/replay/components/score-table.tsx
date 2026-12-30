import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import type { messages } from '@/shared/i18n/messages';

type Column = keyof (typeof messages)['en']['replay']['scorecard']['columns'];

interface ScoreRow {
  key: string;
  name: ReactNode;
  detail?: ReactNode;
  values: readonly (string | number)[];
  isActive?: boolean;
}

interface ScoreTableProps {
  caption: string;
  nameHeader: string;
  columns: readonly Column[];
  rows: readonly ScoreRow[];
}

/** Figures per player. Column names are short; screen readers get the full ones. */
export function ScoreTable({ caption, nameHeader, columns, rows }: ScoreTableProps) {
  const t = useTranslations('replay.scorecard.columns');
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-xs tracking-wider text-fg-muted uppercase">
          <th scope="col" className="py-2 pl-2 text-left font-medium">
            {nameHeader}
          </th>
          {columns.map((column) => (
            <th key={column} scope="col" className="px-1.5 py-2 text-right font-medium">
              <abbr title={t(`${column}.long`)} className="no-underline">
                {t(`${column}.short`)}
              </abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, name, detail, values, isActive }) => (
          <tr key={key} className={cn(isActive && 'bg-subtle')}>
            <th scope="row" className="rounded-l-sm py-2.5 pl-2 text-left font-medium">
              {name}
              {detail && <span className="block font-normal text-fg-muted">{detail}</span>}
            </th>
            {values.map((value, index) => (
              <td
                key={columns[index]}
                className="px-1.5 py-2.5 text-right font-mono text-mono-sm whitespace-nowrap text-fg-muted last:rounded-r-sm"
              >
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
