// A public Pinterest board, read the way Pinterest's own button for websites reads it: no account, no key, the newest 50 pins.
import { z } from 'zod';
import { type Fetched, safeFetch, webUrl } from '../../../core/safe-fetch.ts';
import { Fail } from '../../../core/store.ts';

const LIVE = 'https://widgets.pinterest.com';
const PICTURES = 'https://i.pinimg.com';
const MOST_BYTES = 6 * 2 ** 20;
/** pinterest.com, pl.pinterest.com, pinterest.co.uk … */
const PINTEREST = /^(?:[a-z]{2,3}\.)?pinterest\.(?:[a-z]{2,3}|co\.[a-z]{2}|com\.[a-z]{2})$/;
const SHORT = 'pin.it';
/** What stands first in addresses that are not somebody's board. */
const NOT_A_PERSON = new Set([
  '_',
  'about',
  'business',
  'categories',
  'explore',
  'ideas',
  'login',
  'news_hub',
  'pin',
  'search',
  'settings',
  'today',
  'topics',
  'url_shortener',
]);

/** Tests set the address of a stand-in, which then speaks for all of Pinterest. */
const standIn = () => process.env.PINTEREST_BASE_URL?.replace(/\/$/, '');

export interface Pin {
  id: string;
  /** The address of its picture. */
  image: string;
}
export interface BoardPage {
  name: string;
  /** How many pins the board has. */
  total: number;
  /** Newest first, at most 50. */
  pins: Pin[];
}

const notABoard = () =>
  new Fail(
    400,
    'not_a_board',
    'This is not the link of a board. Open the board and copy its link.',
  );
export const boardGone = () =>
  new Fail(404, 'board_gone', 'No board was found there. It has to be public.');
const boardAway = () => new Fail(502, 'board_away', 'Pinterest did not answer. Try again later.');

/* ---------- which board ---------- */
/** The link in what somebody pasted, which can have words around it. */
function linkIn(text: string): URL {
  const [link] = /https?:\/\/\S+/i.exec(text) ?? [];
  return webUrl(link ?? `https://${text.trim()}`);
}

function boardIn({ hostname, origin, pathname }: URL): string | null {
  if (!PINTEREST.test(hostname) && origin !== standIn()) {
    return null;
  }
  const [user, board] = pathname.split('/').filter(Boolean);
  // /user/_saved/ and the like are lists of everything somebody has, not a board
  const isBoard = user && board && !NOT_A_PERSON.has(user.toLowerCase()) && !board.startsWith('_');
  return isBoard ? `https://www.pinterest.com/${user}/${board}/` : null;
}

/** The plain address of the board that a link leads to. The short links of the Pinterest app are followed. */
export async function findBoard(text: string): Promise<string> {
  let link: URL;
  try {
    link = linkIn(text);
  } catch {
    throw notABoard();
  }
  if (link.hostname === SHORT) {
    const short = standIn() ? `${standIn()}/${SHORT}${link.pathname}` : link.href;
    const opened = await safeFetch(short).catch(() => {
      throw boardAway();
    });
    link = new URL(opened.url);
  }
  const address = boardIn(link);
  if (!address) {
    throw notABoard();
  }
  return address;
}

/* ---------- what is on it ---------- */
const PinAnswer = z.object({
  id: z.string().regex(/^\d{1,30}$/),
  images: z.record(z.string(), z.object({ url: z.string() })).nullish(),
});
const BoardAnswer = z.object({
  data: z.object({
    board: z.object({ name: z.string(), pin_count: z.number() }),
    pins: z.array(z.unknown()),
  }),
});

const isPicture = (address: string) =>
  URL.canParse(address) && [PICTURES, standIn()].includes(new URL(address).origin);

function readPin(answer: unknown): Pin | [] {
  const pin = PinAnswer.safeParse(answer).data;
  const image = pin?.images?.['564x']?.url;
  return pin && image && isPicture(image) ? { id: pin.id, image } : [];
}

export async function readBoardPage(board: string): Promise<BoardPage> {
  const [user, slug] = new URL(board).pathname.split('/').filter(Boolean);
  const address = `${standIn() ?? LIVE}/v3/pidgets/boards/${user}/${slug}/pins/`;
  let answer: Fetched;
  try {
    answer = await safeFetch(address, { accept: 'application/json', max: MOST_BYTES });
  } catch {
    throw boardAway();
  }
  if (answer.status === 404) {
    throw boardGone();
  }
  let page: z.infer<typeof BoardAnswer>;
  try {
    page = BoardAnswer.parse(JSON.parse(answer.body.toString('utf8')));
  } catch {
    throw boardAway();
  }
  const { board: about, pins } = page.data;
  return {
    name: about.name.trim().slice(0, 100) || 'Pinterest',
    total: about.pin_count,
    pins: pins.flatMap(readPin),
  };
}

/** A picture of a pin. Nothing of it is kept here. */
export async function fetchPinPicture(address: string): Promise<{ type: string; body: Buffer }> {
  const gone = () => new Fail(404, 'no_picture', 'Pinterest does not have this picture any more.');
  if (!isPicture(address)) {
    throw gone();
  }
  const { status, type, body } = await safeFetch(address, {
    accept: 'image/*',
    max: MOST_BYTES,
  }).catch(error => {
    throw error instanceof Fail && error.code === 'too_big' ? gone() : boardAway();
  });
  if (status >= 500 || status === 429) {
    throw boardAway();
  }
  if (status !== 200 || !/^image\/(jpeg|png|webp|gif)\b/i.test(type)) {
    throw gone();
  }
  return { type, body };
}

/* ---------- what is new, and what is gone ---------- */
/** Later pins have larger numbers. They are too long for a number of JavaScript. */
export const isNewer = (one: string, other: string) => BigInt(one) > BigInt(other);

/** Those that are still on the board. Of a board with more than 50 pins only the newest can be checked. */
export function stillThere<T extends { id: string }>(known: T[], { total, pins }: BoardPage): T[] {
  const there = new Set(pins.map(pin => pin.id));
  const isWhole = pins.length >= total;
  const isInOrder = pins.every((pin, index) => !index || isNewer(pins[index - 1].id, pin.id));
  const oldest = pins.at(-1)?.id;
  const isOutOfSight = (id: string) => !isWhole && (!isInOrder || !oldest || isNewer(oldest, id));
  return known.filter(({ id }) => there.has(id) || isOutOfSight(id));
}
