import deCommon from './de/common.json';
import deErrors from './de/errors.json';
import deFeedback from './de/feedback.json';
import deHome from './de/home.json';
import deMatches from './de/matches.json';
import enCommon from './en/common.json';
import enErrors from './en/errors.json';
import enFeedback from './en/feedback.json';
import enHome from './en/home.json';
import enMatches from './en/matches.json';

/** One file per feature and locale. English defines the message types. */
const en = {
  common: enCommon,
  errors: enErrors,
  feedback: enFeedback,
  home: enHome,
  matches: enMatches,
};
const de = {
  common: deCommon,
  errors: deErrors,
  feedback: deFeedback,
  home: deHome,
  matches: deMatches,
} satisfies typeof en;

export const messages = { en, de };
