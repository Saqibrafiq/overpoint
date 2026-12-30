'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  type ClubRulePreset,
  clubRuleLimits,
  clubRulePresets,
  type ClubRules,
  fairShare,
  findPreset,
  withOvers,
} from '@/domain/match/club-rules';
import { ChoiceButton } from '@/shared/ui/choice-card';
import { StepperRow, SwitchRow } from '@/shared/ui/setting-row';
import type { StepProps } from './setup-context';
import { ChoiceGroup, StepForm, StepSection } from './step-form';

interface RulesProps {
  rules: ClubRules;
  onChange: (rules: ClubRules) => void;
}

const presets = [...(Object.keys(clubRulePresets) as ClubRulePreset[]), 'custom'] as const;

function Presets({ rules, onChange }: RulesProps) {
  const t = useTranslations('matchSetup.rules');
  // "Custom" can be chosen before anything differs from a preset.
  const [isCustom, setIsCustom] = useState(false);
  const selected = isCustom ? 'custom' : (findPreset(rules) ?? 'custom');

  return (
    <ChoiceGroup title={t('presets.title')}>
      <div className="flex gap-2">
        {presets.map((preset) => (
          <ChoiceButton
            key={preset}
            type="radio"
            name="preset"
            checked={selected === preset}
            onChange={() => {
              setIsCustom(preset === 'custom');
              if (preset !== 'custom') onChange(clubRulePresets[preset]);
            }}
          >
            {t(`presets.${preset}`)}
          </ChoiceButton>
        ))}
      </div>
    </ChoiceGroup>
  );
}

function OversAndPlayers({ rules, onChange }: RulesProps) {
  const t = useTranslations('matchSetup.rules');
  const { oversPerInnings, playersPerSide } = rules;
  // As many overs as the innings has means that there is no limit.
  const bowlerLimit = rules.maxOversPerBowler ?? oversPerInnings;

  function bowlerHint() {
    if (bowlerLimit === oversPerInnings) return t('bowler.noLimit');
    return t(bowlerLimit === fairShare(oversPerInnings) ? 'bowler.fifth' : 'bowler.other');
  }

  return (
    <StepSection title={t('oversAndPlayers')}>
      <div className="flex flex-col gap-6">
        <StepperRow
          label={t('overs.label')}
          hint={t('overs.hint', { overs: oversPerInnings })}
          value={oversPerInnings}
          {...clubRuleLimits.oversPerInnings}
          onValueChange={(overs) => {
            onChange(withOvers(rules, overs));
          }}
        />
        <StepperRow
          label={t('players.label')}
          hint={t('players.hint')}
          value={playersPerSide}
          {...clubRuleLimits.playersPerSide}
          onValueChange={(players) => {
            onChange({ ...rules, playersPerSide: players });
          }}
        />
        <StepperRow
          label={t('bowler.label')}
          hint={bowlerHint()}
          value={bowlerLimit}
          min={1}
          max={oversPerInnings}
          onValueChange={(maxOversPerBowler) => {
            onChange({ ...rules, maxOversPerBowler });
          }}
        />
      </div>
    </StepSection>
  );
}

function Extras({ rules, onChange }: RulesProps) {
  const t = useTranslations('matchSetup.rules');
  return (
    <StepSection title={t('extras')}>
      <div className="flex flex-col gap-6">
        {(['wideRuns', 'noBallRuns'] as const).map((name) => (
          <StepperRow
            key={name}
            label={t(`${name}.label`)}
            hint={t(`${name}.hint`)}
            value={rules[name]}
            min={1}
            max={2}
            onValueChange={(runs) => {
              onChange({ ...rules, [name]: runs });
            }}
          />
        ))}
        {(['rebowlWides', 'freeHit'] as const).map((name) => (
          <SwitchRow
            key={name}
            label={t(`${name}.label`)}
            hint={t(`${name}.${rules[name] ? 'on' : 'off'}`)}
            checked={rules[name]}
            onCheckedChange={(isOn) => {
              onChange({ ...rules, [name]: isOn });
            }}
          />
        ))}
      </div>
    </StepSection>
  );
}

/** The league's rules (FR-MS-02). */
export function RulesStep({ draft, change, save, ...status }: StepProps) {
  const t = useTranslations('matchSetup');
  const { rules } = draft;
  const onChange = (changed: ClubRules) => {
    change({ rules: changed });
  };

  return (
    <StepForm
      step="rules"
      submitLabel={t('steps.next.players')}
      onSubmit={() => {
        save('players');
      }}
      {...status}
    >
      <Presets rules={rules} onChange={onChange} />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
        <OversAndPlayers rules={rules} onChange={onChange} />
        <Extras rules={rules} onChange={onChange} />
      </div>
      <StepSection title={t('rules.lastBatter')}>
        <SwitchRow
          label={t('rules.lastManStands.label')}
          hint={t(`rules.lastManStands.${rules.lastManStands ? 'on' : 'off'}`, {
            wickets: rules.playersPerSide - 1,
          })}
          checked={rules.lastManStands}
          onCheckedChange={(lastManStands) => {
            onChange({ ...rules, lastManStands });
          }}
        />
      </StepSection>
    </StepForm>
  );
}
