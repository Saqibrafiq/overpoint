import path from 'node:path';

/**
 * Cricsheet only offers its latest files. Matches after this date are ignored, so that a build
 * gives the same matches until the date is moved on purpose.
 */
export const snapshotDate = '2026-12-21';

/** Men's and women's T20 and one-day internationals, and the IPL. */
export const archives = ['t20s', 'odis', 'ipl'] as const;

export const archiveUrl = (name: string) => `https://cricsheet.org/downloads/${name}_json.zip`;

const root = path.resolve(import.meta.dirname, '../..');
export const cacheDir = path.join(root, 'data/cache');
export const outputDir = path.join(root, 'public/data');

/** Largest allowed sizes after gzip, in bytes. */
export const budgets = { match: 3_000, index: 400_000 };

/**
 * Matches whose source files contradict themselves, so no replay can agree with the recorded
 * result. The build says when one has been corrected at the source and can be removed here.
 */
export const excludedMatches: Readonly<Record<string, string>> = {
  '423788': 'A wide in the super over is also credited to the batter',
  '1130743': 'An injured batter is not recorded, so the innings never ends',
  '1318381': 'Play continues after the target is reached',
  '1318383': 'The winning run is missing',
  '1318395': 'The winning run is missing',
  '1318396': 'The recorded margin is one run less than the scores',
  '1481295': 'An injured batter is not recorded, so the innings never ends',
  '1487699': 'The recorded margin is one run less than the par score gives',
  '1491604': 'The recorded margin is 8 wickets, but 4 fell',
  '1494583': 'An injured batter is not recorded, so the innings never ends',
  '1495657': 'The recorded margin is one run more than the scores',
  '1506668': 'The recorded margin is one run more than the scores',
  '1536405': 'The recorded margin is one run less than the scores',
  '1549209': 'Play continues after the target is reached',
  '1563762': 'A dismissed batter is listed as batting on the next ball',
};
