'use client';

import { Minus, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentProps, type ReactNode, useId } from 'react';
import { Switch } from './switch';

interface RowProps {
  label: ReactNode;
  hint: string;
  hintId: string;
  children: ReactNode;
}

function SettingRow({ label, hint, hintId, children }: RowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-1 flex-col text-sm">
        {label}
        <p id={hintId} className="text-fg-muted">
          {hint}
        </p>
      </div>
      {children}
    </div>
  );
}

interface SettingProps {
  label: string;
  /** What the current value means. */
  hint: string;
}

export function SwitchRow({ label, hint, ...props }: SettingProps & ComponentProps<typeof Switch>) {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <SettingRow
      hint={hint}
      hintId={hintId}
      label={
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
      }
    >
      <Switch id={id} aria-describedby={hintId} {...props} />
    </SettingRow>
  );
}

interface StepperRowProps extends SettingProps {
  value: number;
  min: number;
  max: number;
  onValueChange: (value: number) => void;
}

/** A small number that people change by one or two. */
export function StepperRow({ label, hint, value, min, max, onValueChange }: StepperRowProps) {
  const t = useTranslations('common.stepper');
  const id = useId();
  const hintId = `${id}-hint`;
  const buttons = {
    less: { icon: <Minus aria-hidden />, next: value - 1 },
    more: { icon: <Plus aria-hidden />, next: value + 1 },
  };

  const button = (name: keyof typeof buttons) => {
    const { icon, next } = buttons[name];
    const isPossible = next >= min && next <= max;
    return (
      <button
        type="button"
        aria-label={t(name, { label })}
        // Not "disabled", which would take the focus away at the last step.
        aria-disabled={!isPossible}
        onClick={() => {
          if (isPossible) onValueChange(next);
        }}
        className="flex size-12 items-center justify-center rounded-md border border-line-strong bg-subtle focus-ring transition-colors hover:bg-hover aria-disabled:opacity-40 [&_svg]:size-5"
      >
        {icon}
      </button>
    );
  };

  return (
    <SettingRow
      hint={hint}
      hintId={hintId}
      label={
        <span id={id} className="font-medium">
          {label}
        </span>
      }
    >
      <div
        role="group"
        aria-labelledby={id}
        aria-describedby={hintId}
        className="flex shrink-0 items-center"
      >
        {button('less')}
        <output className="w-15 text-center font-mono text-mono-lg font-semibold">{value}</output>
        {button('more')}
      </div>
    </SettingRow>
  );
}
