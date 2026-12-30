import deCommon from './de/common.json';
import deHome from './de/home.json';
import enCommon from './en/common.json';
import enHome from './en/home.json';

/** One file per feature and locale. English defines the message types. */
const en = { common: enCommon, home: enHome };
const de = { common: deCommon, home: deHome } satisfies typeof en;

export const messages = { en, de };
