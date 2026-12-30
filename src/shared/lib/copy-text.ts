/** Copies text and tells whether it worked. Browsers can block it, so keep the text visible. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
