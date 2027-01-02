import deAuth from './de/auth.json';
import deClub from './de/club.json';
import deCommon from './de/common.json';
import deCricket from './de/cricket.json';
import deErrors from './de/errors.json';
import deFeedback from './de/feedback.json';
import deHome from './de/home.json';
import deMatchSetup from './de/match-setup.json';
import deMatches from './de/matches.json';
import deReplay from './de/replay.json';
import deScoring from './de/scoring.json';
import enAuth from './en/auth.json';
import enClub from './en/club.json';
import enCommon from './en/common.json';
import enCricket from './en/cricket.json';
import enErrors from './en/errors.json';
import enFeedback from './en/feedback.json';
import enHome from './en/home.json';
import enMatchSetup from './en/match-setup.json';
import enMatches from './en/matches.json';
import enReplay from './en/replay.json';
import enScoring from './en/scoring.json';

/** One file per feature and locale. English defines the message types. */
const en = {
  auth: enAuth,
  club: enClub,
  common: enCommon,
  cricket: enCricket,
  errors: enErrors,
  feedback: enFeedback,
  home: enHome,
  matchSetup: enMatchSetup,
  matches: enMatches,
  replay: enReplay,
  scoring: enScoring,
};
const de = {
  auth: deAuth,
  club: deClub,
  common: deCommon,
  cricket: deCricket,
  errors: deErrors,
  feedback: deFeedback,
  home: deHome,
  matchSetup: deMatchSetup,
  matches: deMatches,
  replay: deReplay,
  scoring: deScoring,
} satisfies typeof en;

export const messages = { en, de };
