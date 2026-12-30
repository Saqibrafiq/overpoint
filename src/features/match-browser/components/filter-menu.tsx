'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Chip } from '@/shared/ui/chip';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/shared/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';

interface FilterOption {
  value: string;
  label: string;
}

interface FilterMenuProps {
  name: string;
  value: string | null;
  options: readonly FilterOption[];
  onChange: (value: string | null) => void;
  /** Replaces the text for an empty list, such as while options load. */
  status?: ReactNode;
  onOpen?: () => void;
}

const searchFrom = 9;

/** One filter: a chip that names its choice and opens the options. */
export function FilterMenu({ name, value, options, onChange, ...props }: FilterMenuProps) {
  const t = useTranslations('matches.filters');
  const [isOpen, setIsOpen] = useState(false);
  const chosen = options.find((option) => option.value === value)?.label ?? value;
  const isSearchable = options.length >= searchFrom || props.status !== undefined;

  const choose = (next: string | null) => {
    onChange(next);
    setIsOpen(false);
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) props.onOpen?.();
      }}
    >
      <PopoverTrigger asChild>
        <Chip selected={chosen !== null} className="max-w-full">
          <span className="truncate">
            {chosen === null ? name : t('active', { name, value: chosen })}
          </span>
          <ChevronDown aria-hidden className="shrink-0" />
        </Chip>
      </PopoverTrigger>
      <PopoverContent aria-label={name}>
        <Command label={name}>
          {isSearchable && <CommandInput placeholder={t('find', { name })} />}
          <CommandList>
            <CommandEmpty>{props.status ?? t('nothing')}</CommandEmpty>
            {options.length > 0 && (
              <Option
                label={t('any')}
                isChosen={value === null}
                onChoose={() => {
                  choose(null);
                }}
              />
            )}
            {options.map((option) => (
              <Option
                key={option.value}
                label={option.label}
                isChosen={option.value === value}
                onChoose={() => {
                  choose(option.value);
                }}
              />
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

interface OptionProps {
  label: string;
  isChosen: boolean;
  onChoose: () => void;
}

function Option({ label, isChosen, onChoose }: OptionProps) {
  return (
    <CommandItem value={label} onSelect={onChoose} aria-checked={isChosen}>
      <span className="flex-1">{label}</span>
      {isChosen && <Check aria-hidden className="size-4 shrink-0" />}
    </CommandItem>
  );
}
