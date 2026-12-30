'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Segmented } from '@/shared/ui/segmented';
import { TextAreaField } from '@/shared/ui/text-field';
import { parseNames } from '../domain/names';

interface OpponentsProps {
  teamName: string;
  names: readonly string[];
  size: number;
  onChange: (names: string[]) => void;
}

/** The return key goes on to the next name instead of sending the form. */
function focusNextName(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  event.currentTarget.closest('li')?.nextElementSibling?.querySelector('input')?.focus();
}

function NameInputs({ names, size, onChange }: Omit<OpponentsProps, 'teamName'>) {
  const t = useTranslations('matchSetup.opponents');
  const all = Array.from({ length: size }, (_, index) => names[index] ?? '');

  return (
    <>
      <ol className="flex flex-col gap-2">
        {all.map((name, index) => (
          <li key={index} className="relative">
            <Input
              aria-label={t('player', { number: index + 1 })}
              className="pl-12"
              autoComplete="off"
              enterKeyHint="next"
              maxLength={80}
              value={name}
              onKeyDown={focusNextName}
              onChange={(event) => {
                onChange(all.with(index, event.target.value));
              }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-mono text-mono-sm text-fg-muted"
            >
              {index + 1}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-fg-muted">{t('hint')}</p>
    </>
  );
}

function PasteNames({ size, onPaste }: { size: number; onPaste: (names: string[]) => void }) {
  const t = useTranslations('matchSetup.opponents.paste');
  const [text, setText] = useState('');
  const names = parseNames(text).map((name) => name.slice(0, 80));

  return (
    <div className="flex flex-col gap-3">
      <TextAreaField
        label={t('label')}
        rows={size}
        placeholder={t('placeholder')}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <p role="status" className="text-sm text-fg-muted">
        {names.length > size ? t('tooMany', { count: names.length, size }) : t('hint')}
      </p>
      <Button
        variant="secondary"
        disabled={names.length === 0}
        onClick={() => {
          onPaste(names.slice(0, size));
        }}
      >
        {t('use', { count: Math.min(names.length, size) })}
      </Button>
    </div>
  );
}

const ways = ['names', 'placeholders', 'paste'] as const;

/** The opposition: by name, as "Opposition 1…11", or from a list someone sent (FR-MS-03). */
export function Opponents({ teamName, names, size, onChange }: OpponentsProps) {
  const t = useTranslations('matchSetup.opponents');
  const [way, setWay] = useState<(typeof ways)[number]>('names');
  // Kept while placeholders are chosen, so that nobody has to type them again.
  const [typed, setTyped] = useState(names);
  const known = names.slice(0, size).filter((name) => name.trim()).length;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-h4 break-words">{t('title', { team: teamName, count: known, size })}</h2>
      <Segmented
        label={t('ways.label')}
        value={way}
        options={ways.map((value) => ({ value, label: t(`ways.${value}`, { size }) }))}
        className="w-full"
        onValueChange={(next) => {
          if (next === 'placeholders') {
            setTyped(names);
            onChange([]);
          } else if (way === 'placeholders') {
            onChange([...typed]);
          }
          setWay(next);
        }}
      />
      {way === 'names' && <NameInputs names={names} size={size} onChange={onChange} />}
      {way === 'placeholders' && (
        <p className="rounded-md bg-subtle p-4 text-sm">{t('placeholders', { size })}</p>
      )}
      {way === 'paste' && (
        <PasteNames
          size={size}
          onPaste={(pasted) => {
            onChange(pasted);
            setWay('names');
          }}
        />
      )}
    </section>
  );
}
