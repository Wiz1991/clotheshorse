// The addresses a web search returned, as the pages themselves have them.
import type { generateText } from 'ai';
import type { Ask } from './ask.ts';

/** OpenAI adds a mark of its own to addresses. */
export const withoutMark = (text: string) =>
  text
    .replace(/\?utm_source=(?:openai|chatgpt\.com)&/g, '?')
    .replace(/[?&]utm_source=(?:openai|chatgpt\.com)(?![\w.])/g, '');

/** On this site or a part of it. */
const isOnSite = (address: string, site: string) => {
  const host = URL.parse(address)?.hostname;
  return host === site || !!host?.endsWith(`.${site}`);
};

/** Google's search answers with links of its own. This says where each of them leads: the first hop is asked for, the page itself is not opened. Any other address leads to itself. */
async function targetOf(address: string): Promise<string> {
  const link = URL.parse(address);
  const homes = ['https://vertexaisearch.cloud.google.com'];
  if (process.env.GEMINI_BASE_URL) {
    homes.push(new URL(process.env.GEMINI_BASE_URL).origin);
  }
  if (!link?.pathname.startsWith('/grounding-api-redirect/') || !homes.includes(link.origin)) {
    return address;
  }
  try {
    const response = await fetch(link, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
    await response.body?.cancel();
    const target = response.headers.get('location');
    return target && /^https?:/.test(target) ? target : address;
  } catch {
    // it stays the link it was, which no answer can name
    return address;
  }
}

type Sources = Awaited<ReturnType<typeof generateText>>['sources'];
/** Notes where each result of a search really leads, and tells `listed` of those on the sites that were asked for. */
export async function followLinks(
  sources: Sources,
  targets: Map<string, string>,
  web: Ask<unknown>['web'],
) {
  await Promise.all(
    sources.map(async source => {
      if (source.sourceType === 'url') {
        const target = withoutMark(await targetOf(source.url));
        targets.set(source.url, target);
        if (!web?.domains?.length || web.domains.some(site => isOnSite(target, site))) {
          web?.listed?.(target);
        }
      }
    }),
  );
}
