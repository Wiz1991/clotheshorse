// The addresses a web search returned, as the pages themselves have them.

/** OpenAI adds a mark of its own to addresses. */
export const withoutMark = (text: string) =>
  text
    .replace(/\?utm_source=(?:openai|chatgpt\.com)&/g, '?')
    .replace(/[?&]utm_source=(?:openai|chatgpt\.com)(?![\w.])/g, '');

/** On this site or a part of it. */
export const isOnSite = (address: string, site: string) => {
  try {
    const host = new URL(address).hostname;
    return host === site || host.endsWith(`.${site}`);
  } catch {
    return false;
  }
};

/** Google's search answers with links of its own that lead to the page. This says where each of them leads. */
export async function followSearchLinks(addresses: string[]): Promise<Map<string, string>> {
  const targets = new Map<string, string>();
  await Promise.all(
    [...new Set(addresses)].slice(0, 60).map(async address => {
      try {
        const target = await targetOf(new URL(address));
        if (target) {
          targets.set(address, target);
        }
      } catch {
        // it stays the link it was, which no answer can name
      }
    }),
  );
  return targets;
}
/** Only the first hop is asked for, the page itself is not opened. */
async function targetOf(link: URL): Promise<string | null> {
  if (!isSearchLink(link)) {
    return null;
  }
  const response = await fetch(link, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
  const target = response.headers.get('location');
  await response.body?.cancel();
  return target && /^https?:/.test(target) ? target : null;
}
function isSearchLink(link: URL) {
  const testServer = process.env.GEMINI_BASE_URL && new URL(process.env.GEMINI_BASE_URL).origin;
  return (
    link.pathname.startsWith('/grounding-api-redirect/') &&
    (link.origin === 'https://vertexaisearch.cloud.google.com' || link.origin === testServer)
  );
}
