/** Only web addresses become links. */
export function getShopLink(address: string): string | undefined {
  try {
    const url = new URL(address);
    return /^https?:$/.test(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Something with a dot in it, such as shop.com. */
export const looksLikeLink = (text: string) => /\w\.\w/.test(text);

/** An address as people type it: without spaces around it, and often without https. */
export function completeLink(text: string): string {
  const link = text.trim();
  return /^https?:/i.test(link) ? link : `https://${link}`;
}
