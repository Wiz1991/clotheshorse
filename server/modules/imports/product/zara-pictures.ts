// The pictures and the address of a Zara product, from the lists that Zara publishes for search engines. Its pages stay closed to a server, these lists are open. Off unless the server asks for it: they are meant for finding products, not for a service built on them.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { cap, DAY } from '../../../../shared/logic.ts';
import { dataDir } from '../../../core/paths.ts';
import { safeFetch } from '../../../core/safe-fetch.ts';
import { shopOf } from './shops.ts';

const unzip = promisify(gunzip);
const LARGEST_LIST = 64 * 2 ** 20;
const KEEP = 7 * DAY;
/** For a product that is not in the kept lists: it may be new. */
const KEEP_WHEN_MISSING = DAY;
const MOST_LISTS = 12;
const MOST_PICTURES = 20;

const listsAddress = () =>
  (process.env.ZARA_LISTS_URL || 'https://www.zara.com/sitemaps').replace(/\/+$/, '');
const isOn = () => process.env.ZARA_PICTURES === '1';

/** Its own pictures first: the garment alone, then somebody wearing it, then its other colours. Empty when there are none, or when this is off. */
export async function zaraPictures(address: string): Promise<string[]> {
  const url = new URL(address);
  const [, country, language] = /^\/([a-z]{2})\/([a-z]{2})\//.exec(url.pathname) ?? [];
  const page = /-p\d{8}\.html$/.exec(url.pathname)?.[0];
  if (!isOn() || !country || !page || shopOf(url.hostname).name !== 'Zara') {
    return [];
  }
  const place = `${country}-${language}`;
  try {
    const kept = await findIn(await listsFor(place, KEEP), page);
    return kept ?? (await findIn(await listsFor(place, KEEP_WHEN_MISSING), page)) ?? [];
  } catch {
    return []; // a picture is not worth failing for
  }
}

async function findIn(lists: string[], page: string): Promise<string[] | undefined> {
  for (const list of lists) {
    const entry = entryOf(await readList(list), page);
    if (entry) {
      return picturesIn(entry);
    }
  }
}

/* ---------- by the number on a label ---------- */
export interface ListedAtZara {
  url: string;
  /** made from its address */
  name: string;
  /** In the colour of the label only. Empty when that colour is no longer sold. */
  pictures: string[];
  isColourShownFirst: boolean;
}

/** The product with the number "5755/403", or "5755/403/717" with its colour. Null when it is no longer sold, or when this is off. */
export async function findInZaraLists(
  number: string,
  country: string,
): Promise<ListedAtZara | null> {
  const [article, colour] = [number.slice(0, 8).replace('/', ''), number.split('/')[2]];
  if (!isOn() || !/^\d{7}$/.test(article)) {
    return null;
  }
  const place = country === 'GB' ? 'uk' : country.toLowerCase();
  try {
    const kept = await entriesOf(await listsFor(place, KEEP), article);
    const entries = kept.length
      ? kept
      : await entriesOf(await listsFor(place, KEEP_WHEN_MISSING), article);
    return listedAs(entries, colour);
  } catch {
    return null; // the web can still be searched
  }
}

/** A digit in front of the article tells clothes from shoes, bags and things for the home. */
async function entriesOf(lists: string[], article: string): Promise<string[]> {
  const page = new RegExp(`<loc>[^<]*-p\\d${article}\\.html</loc>[^]*?</url>`, 'g');
  const found: string[] = [];
  for (const list of lists) {
    found.push(...((await readList(list)).match(page) ?? []));
  }
  return found;
}

function listedAs(entries: string[], colour: string | undefined): ListedAtZara | null {
  const inColour = (entry: string) =>
    picturesIn(entry).filter(picture => !colour || partsOf(picture).colour?.endsWith(colour));
  const fitting = entries.length > 1 ? entries.filter(entry => inColour(entry).length) : entries;
  const url = /<loc>([^<]+)<\/loc>/.exec(fitting[0] ?? '')?.[1];
  // two articles with one number: a guess is worse than a search
  if (fitting.length !== 1 || !url) {
    return null;
  }
  const pictures = inColour(fitting[0]);
  return {
    url,
    name: nameIn(url),
    pictures,
    isColourShownFirst: pictures.length > 0 && pictures[0] === picturesIn(fitting[0])[0],
  };
}

/** ".../sweter-z-we%C5%82ny-p05755403.html" is called "Sweter z wełny". */
function nameIn(url: string): string {
  const slug = new URL(url).pathname.split('/').at(-1)!;
  const words = decodeURIComponent(slug)
    .replace(/-p\d{8}\.html$/, '')
    .replace(/-+/g, ' ');
  return cap(words);
}

/* ---------- one product in a list ---------- */
function entryOf(list: string, page: string): string | undefined {
  const at = list.indexOf(`${page}</loc>`);
  const end = list.indexOf('</url>', at);
  return at < 0 || end < 0 ? undefined : list.slice(at, end);
}

/** "05755403717-e1" is product 5755/403 in colour 717. The letter e stands for the garment alone, p and a for somebody wearing it. */
const partsOf = (picture: string) => {
  const [, colour, kind] = /\/(\d{11})-([a-z]+)\d*\//.exec(picture) ?? [];
  return { colour, isAlone: kind === 'e' };
};

export function picturesIn(entry: string): string[] {
  const pictures = [...entry.matchAll(/<image:loc>([^<]{1,1000})<\/image:loc>/g)].map(match =>
    match[1].replaceAll('&amp;', '&'),
  );
  const firstColour = pictures.length ? partsOf(pictures[0]).colour : undefined;
  const rank = (picture: string) => {
    const { colour, isAlone } = partsOf(picture);
    return (colour === firstColour ? 0 : 2) + (isAlone ? 0 : 1);
  };
  return pictures.sort((a, b) => rank(a) - rank(b)).slice(0, MOST_PICTURES);
}

/* ---------- the lists, kept on the disk ---------- */
const folder = () => join(dataDir(), 'cache', 'zara');
const readList = async (file: string) =>
  (await unzip(await readFile(file), { maxOutputLength: LARGEST_LIST })).toString('utf8');

const onTheirWay = new Map<string, Promise<string[]>>();

/** Several products at once wait for the same download. */
function listsFor(place: string, keep: number): Promise<string[]> {
  const key = `${place} ${keep}`; // who needs fresh lists does not wait for old ones
  const underWay = onTheirWay.get(key);
  if (underWay) {
    return underWay;
  }
  const lists = keptOrNew(place, keep).finally(() => onTheirWay.delete(key));
  onTheirWay.set(key, lists);
  return lists;
}

async function keptOrNew(place: string, keep: number): Promise<string[]> {
  const index = await readList(await keptFile('sitemap-index.xml.gz', keep));
  const files: string[] = [];
  for (const name of namesFor(place, index)) {
    files.push(await keptFile(name, keep));
  }
  return files;
}

/** Only one language of a country has pictures. The products are the same in all of them. */
function namesFor(place: string, index: string): string[] {
  const [country] = place.split('-');
  const inCountry = index.match(
    new RegExp(`sitemap-images-${country}-[a-z]{2}(?:-\\d+)?\\.xml\\.gz`, 'g'),
  );
  const all = [...new Set(inCountry)];
  const inLanguage = all.filter(name => name.startsWith(`sitemap-images-${place}`));
  return (inLanguage.length ? inLanguage : all).slice(0, MOST_LISTS);
}

async function keptFile(name: string, keep: number): Promise<string> {
  const file = join(folder(), name);
  const info = await stat(file).catch(() => null);
  if (info && info.mtimeMs > Date.now() - keep) {
    return file;
  }
  const { status, body } = await safeFetch(`${listsAddress()}/${name}`, { timeout: 60_000 });
  if (status !== 200) {
    throw new Error(`no list ${name}`);
  }
  await mkdir(folder(), { recursive: true });
  // written beside it first, so that a half one is never read
  const half = `${file}.${randomUUID()}.new`;
  await writeFile(half, body);
  await rename(half, file);
  return file;
}
