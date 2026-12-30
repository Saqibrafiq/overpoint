export type FeaturedTag = 'superOver' | 'oneRun' | 'collapse';

/** Finals that are worth a replay, by match id. Shown in ascending order of the id. */
export const featuredMatches: Readonly<Record<string, FeaturedTag>> = {
  // Women's World Cup 2017: England beat India by 9 runs. India's last 7 wickets fell for 28.
  '1085975': 'collapse',
  // World Cup 2019: England and New Zealand tied twice.
  '1144530': 'superOver',
  // IPL 2019: Mumbai beat Chennai by 1 run.
  '1181768': 'oneRun',
};
