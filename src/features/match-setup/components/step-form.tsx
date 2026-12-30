import { ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { SubmitButton } from '@/shared/ui/submit-button';
import { stageOf, stages, type Step } from '../domain/steps';
import { BackButton } from './back-button';
import type { StepProps } from './setup-context';

interface StepFormProps extends Pick<StepProps, 'isPending' | 'errorMessage' | 'goTo'> {
  step: Step;
  onSubmit: () => void;
  submitLabel: string;
  submitIcon?: ReactNode;
  /** On small screens, something else comes before the next step. */
  smallScreenNext?: { label: string; onClick: () => void } | undefined;
  children: ReactNode;
}

/** The frame of every step. Its buttons stay in reach at the bottom of small screens. */
export function StepForm({ step, goTo, onSubmit, smallScreenNext, ...props }: StepFormProps) {
  const t = useTranslations('matchSetup.steps');
  const { isPending, errorMessage, submitIcon = <ArrowRight aria-hidden /> } = props;

  return (
    <form
      noValidate
      className="flex flex-1 flex-col gap-8"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {props.children}
      <div
        data-bottom-bar
        className="sticky bottom-0 z-30 -mx-4 mt-auto border-t bg-raised px-4 py-4 md:-mx-6 md:px-6 lg:static lg:z-auto lg:mx-0 lg:mt-0 lg:border-t-0 lg:bg-transparent lg:p-0"
      >
        <div className={cn(errorMessage && 'pb-3')}>
          <FieldError id="step-error" message={errorMessage} />
        </div>
        <div className="flex justify-end gap-3">
          <BackButton
            to={stages[stages.indexOf(stageOf(step)) - 1]}
            goTo={goTo}
            size="lg"
            className="hidden lg:inline-flex"
          >
            {t('back')}
          </BackButton>
          {smallScreenNext && (
            <Button
              size="lg"
              disabled={isPending}
              className="flex-1 lg:hidden"
              onClick={smallScreenNext.onClick}
            >
              <ArrowRight aria-hidden />
              {smallScreenNext.label}
            </Button>
          )}
          <SubmitButton
            isPending={isPending}
            className={cn('flex-1 lg:flex-none', smallScreenNext && 'hidden lg:inline-flex')}
          >
            {submitIcon}
            {props.submitLabel}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}

/** A part of a step with its own title. */
export function StepSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-h4">{title}</h2>
      {children}
    </section>
  );
}

/** A question with a few answers. */
export function ChoiceGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-4">
        <h2 className="text-h4">{title}</h2>
      </legend>
      {children}
    </fieldset>
  );
}
