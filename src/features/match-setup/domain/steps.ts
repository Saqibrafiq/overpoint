/** Small screens show our players and the opposition one after the other. */
export const steps = ['details', 'rules', 'players', 'opponents', 'toss'] as const;
export type Step = (typeof steps)[number];

/** What people see as steps: both teams together are one. */
export const stages = ['details', 'rules', 'players', 'toss'] as const;
export type Stage = (typeof stages)[number];

export const stageOf = (step: Step): Stage => (step === 'opponents' ? 'players' : step);
