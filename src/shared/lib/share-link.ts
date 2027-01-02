import { copyText } from './copy-text';

/** Phones offer their own way to send something. Everywhere else the link is copied. */
export async function shareLink(link: { title: string; url: string }) {
  if ('share' in navigator) {
    // Closing the dialog of the phone isn't an error.
    await navigator.share(link).catch(() => undefined);
    return 'shared';
  }
  return (await copyText(link.url)) ? 'copied' : 'failed';
}
