import { useTranslations } from 'next-intl';
import { SelectField } from '@/shared/ui/select-field';
import { substitute, type Wicket, type WicketKind, wicketQuestions } from '../domain/balls';
import type { WicketPlan } from '../domain/wicket-plan';
import { Choices } from './choices';
import { useNames } from './match-context';

export interface Answers extends Omit<Wicket, 'how'> {
  how: WicketKind | null;
  incoming: string | null;
  /** The batter the scorer says will face, if it isn't the usual one. */
  facing: string | null;
}

export interface QuestionProps {
  answers: Answers;
  change: (change: Partial<Answers>) => void;
}

/** The usual batter is chosen already. The scorer may have seen it differently. */
function WhoFaces({ answers, change, pair }: QuestionProps & { pair: readonly string[] }) {
  const t = useTranslations('scoring.wicket');
  const names = useNames();
  if (pair.length < 2) return null;
  return (
    <Choices
      title={t('faces')}
      name="faces"
      columns={2}
      options={pair
        .toSorted((a, b) => a.localeCompare(b))
        .map((value) => ({ value, label: names.player(value) }))}
      value={answers.facing ?? pair[0] ?? null}
      onChange={(facing) => {
        change({ facing });
      }}
    />
  );
}

function Fielder({ answers, change, fielders }: Omit<PeopleProps, 'plan' | 'asksWhoFaces'>) {
  const t = useTranslations('scoring.wicket');
  const names = useNames();
  const asked = answers.how && wicketQuestions[answers.how].fielder;
  if (!asked) return null;
  return (
    <SelectField
      label={t('fielder')}
      value={answers.fielder ?? ''}
      options={[
        { value: '', label: t(asked === 'needed' ? 'choose' : 'unknown') },
        ...[...fielders, substitute].map((value) => ({ value, label: names.player(value) })),
      ]}
      onChange={(event) => {
        change({ fielder: event.target.value || null });
      }}
    />
  );
}

interface PeopleProps extends QuestionProps {
  fielders: readonly string[];
  plan: WicketPlan | null;
  asksWhoFaces: boolean;
}

export function People({ answers, change, fielders, plan, asksWhoFaces }: PeopleProps) {
  const t = useTranslations('scoring.wicket');
  const names = useNames();
  const toOption = (value: string) => ({ value, label: names.player(value) });
  if (!answers.how) return null;
  const waiting = plan?.waiting ?? [];

  return (
    <>
      <div className="grid grid-cols-2 items-start gap-2">
        <Fielder answers={answers} change={change} fielders={fielders} />
        {waiting.length > 0 && (
          <SelectField
            label={t('next')}
            value={plan?.ball.incomingBatter ?? ''}
            options={waiting.map(toOption)}
            onChange={(event) => {
              change({ incoming: event.target.value, facing: null });
            }}
          />
        )}
      </div>
      {asksWhoFaces && <WhoFaces answers={answers} change={change} pair={plan?.pair ?? []} />}
    </>
  );
}
