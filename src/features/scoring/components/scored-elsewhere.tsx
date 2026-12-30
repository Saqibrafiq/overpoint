'use client';

import { Smartphone } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import type { MatchState } from '@/domain/events/state';
import { toAppError } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { oversText } from '../domain/match-view';
import { boxStyle, Fact, Message } from './message';
import { ScreenFrame } from './screen-frame';

interface HeldProps {
  title: string;
  subtitle: string | undefined;
  back: ReactNode;
  match: MatchState | null;
  savedAt: string | null;
  /** Balls that were never sent from this phone. */
  unsent: number;
  onTakeOver: () => Promise<unknown>;
}

/** Only one device scores at a time (FR-SC-12). This one can only take over. */
export function ScoredElsewhere({ match, savedAt, unsent, onTakeOver, ...frame }: HeldProps) {
  const t = useTranslations('scoring.held');
  const errors = useTranslations('errors.messages');
  const format = useFormatter();
  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState<string>();
  const state = match?.innings.at(-1)?.state;

  async function takeOver() {
    setIsPending(true);
    try {
      await onTakeOver();
    } catch (thrown) {
      setMessage(errors(toAppError(thrown).messageKey));
      setIsPending(false);
    }
  }

  return (
    <ScreenFrame
      {...frame}
      footer={
        <>
          <FieldError id="take-over-error" message={message} />
          <Button size="lg" disabled={isPending} onClick={() => void takeOver()}>
            <Smartphone aria-hidden />
            {t('takeOver')}
          </Button>
        </>
      }
    >
      <Message
        tone="warning"
        icon={<Smartphone aria-hidden />}
        title={t('title')}
        description={t('description')}
      >
        <dl className={boxStyle}>
          {state && (
            <Fact
              label={t('score')}
              value={`${String(state.runs)}/${String(state.wickets)} (${oversText(state)})`}
            />
          )}
          {savedAt && (
            <Fact
              label={t('savedAt')}
              value={format.dateTime(new Date(savedAt), { hour: '2-digit', minute: '2-digit' })}
            />
          )}
        </dl>
        <p className="text-sm text-fg-muted">
          {unsent > 0 ? t('unsent', { count: unsent }) : t('hint')}
        </p>
      </Message>
    </ScreenFrame>
  );
}
