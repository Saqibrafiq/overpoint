import { Check, ChevronLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef } from 'react';
import { cn } from '@/shared/lib/cn';
import { stageOf, stages, type Step, steps } from '../domain/steps';
import { BackButton } from './back-button';
import { useSetup } from './setup-context';

interface FrameProps {
  step: Step;
  goTo: (step: Step) => void;
}

/** Moves the focus and the page to the top, whenever another step replaces the current one. */
function useStepFocus(step: Step) {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  return heading;
}

/** On small screens: which of the steps this is. */
function Progress({ step }: { step: Step }) {
  const t = useTranslations('matchSetup.steps');
  const current = stages.indexOf(stageOf(step));
  return (
    <div className="flex flex-col gap-2 lg:hidden">
      <div aria-hidden className="flex gap-1.5">
        {stages.map((stage, index) => (
          <span
            key={stage}
            className={cn('h-1 flex-1 rounded-full', index <= current ? 'bg-primary' : 'bg-hover')}
          />
        ))}
      </div>
      <p className="text-sm text-fg-muted">
        {t('progress', { step: current + 1, count: stages.length })}
      </p>
    </div>
  );
}

/** On large screens: all steps. Finished ones can be opened again. */
function StepList({ step, goTo }: FrameProps) {
  const t = useTranslations('matchSetup.steps');
  const current = stages.indexOf(stageOf(step));
  return (
    <nav aria-label={t('label')} className="hidden lg:block">
      <ol className="flex flex-col gap-1">
        {stages.map((stage, index) => {
          const isDone = index < current;
          const isCurrent = index === current;
          return (
            <li key={stage}>
              <button
                type="button"
                aria-current={isCurrent ? 'step' : undefined}
                disabled={index > current}
                onClick={() => {
                  goTo(stage);
                }}
                className={cn(
                  'flex h-12 w-full items-center gap-3 rounded-sm px-3 focus-ring transition-colors',
                  isCurrent ? 'bg-subtle font-medium' : 'text-fg-muted',
                  isDone && 'hover:text-fg',
                )}
              >
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full border border-line-strong text-xs font-medium',
                    isCurrent && 'border-primary bg-primary text-fg-on-primary',
                    isDone && 'border-success-subtle bg-success-subtle text-fg-success',
                  )}
                >
                  {isDone ? <Check aria-hidden className="size-3.5" /> : index + 1}
                </span>
                {t(`names.${stage}`)}
                {isDone && <span className="sr-only">({t('done')})</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface SetupFrameProps extends FrameProps {
  /** Empty until the first step is saved. */
  opponentName: string;
  children: ReactNode;
}

/** The title, the steps, and the card with the current one. Small screens have no card. */
export function SetupFrame({ step, goTo, opponentName, children }: SetupFrameProps) {
  const t = useTranslations('matchSetup');
  const { club } = useSetup();
  const heading = useStepFocus(step);
  const stage = stageOf(step);

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <BackButton
            to={steps[steps.indexOf(step) - 1]}
            goTo={goTo}
            size="icon-lg"
            className="-ml-3 lg:hidden"
            aria-label={t('steps.back')}
          >
            <ChevronLeft aria-hidden />
          </BackButton>
          <div className="flex min-w-0 flex-col lg:gap-2">
            <h1
              ref={heading}
              tabIndex={-1}
              className="w-fit rounded-xs text-h4 focus-ring lg:text-h1"
            >
              {t(stage === 'toss' ? 'steps.names.toss' : 'title')}
            </h1>
            <p className="text-sm text-fg-muted lg:hidden">{t(`steps.names.${stage}`)}</p>
            <p className="hidden text-lg break-words text-fg-muted lg:block">
              {opponentName ? t('teams', { club: club.name, opponent: opponentName }) : club.name}
            </p>
          </div>
        </div>
        <Progress step={step} />
      </div>
      <div className="flex flex-1 flex-col gap-10 lg:grid lg:flex-none lg:grid-cols-5 lg:items-start">
        <StepList step={step} goTo={goTo} />
        <div className="flex flex-1 flex-col lg:col-span-4 lg:rounded-lg lg:border lg:bg-surface lg:p-8">
          {children}
        </div>
      </div>
    </>
  );
}
