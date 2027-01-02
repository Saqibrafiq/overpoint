import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { ChoiceButton } from '@/shared/ui/choice-card';

interface ChoicesProps<Value extends string | number> {
  title: string;
  /** The same for all buttons of one question. */
  name: string;
  options: readonly { value: Value; label: ReactNode; isDisabled?: boolean }[];
  value: Value | null;
  onChange: (value: Value) => void;
  columns: 2 | 3 | 4 | 5;
  /** The question is clear from what is around it. */
  hidesTitle?: boolean;
}

const columnStyle = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' };

/** One question with short answers. */
export function Choices<Value extends string | number>({
  title,
  name,
  options,
  value,
  onChange,
  ...look
}: ChoicesProps<Value>) {
  return (
    <fieldset className="min-w-0">
      <legend className={look.hidesTitle ? 'sr-only' : 'mb-2 text-sm font-medium'}>{title}</legend>
      <div className={cn('grid gap-2', columnStyle[look.columns])}>
        {options.map((option) => (
          <ChoiceButton
            key={option.value}
            type="radio"
            name={name}
            checked={option.value === value}
            disabled={option.isDisabled}
            onChange={() => {
              onChange(option.value);
            }}
          >
            {option.label}
          </ChoiceButton>
        ))}
      </div>
    </fieldset>
  );
}

export const toRunOptions = (runs: readonly number[]) =>
  runs.map((value) => ({ value, label: String(value) }));
