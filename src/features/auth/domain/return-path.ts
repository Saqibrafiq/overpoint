const origin = 'https://overpoint.invalid';

/** Where to go after signing in. Only pages of this app, so a link can't lead to another site. */
export function toReturnPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/';
  const url = URL.parse(value, origin);
  // Browsers read "//evil.com" and "/\evil.com" as another site, and so does the URL parser.
  if (url?.origin !== origin) return '/';
  const path = url.pathname + url.search;
  return path.startsWith('//') ? '/' : path;
}
