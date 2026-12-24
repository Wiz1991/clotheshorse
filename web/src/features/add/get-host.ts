/** "arket.com" of a link. Empty when it is not one. */
export function getHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}
