// Follows one public Pinterest board. Once a day it looks for new pins, and only those are shown to a model. Words and colours are kept, pictures are not.
import sharp from 'sharp';
import { HOUR } from '../../../../shared/logic.ts';
import type { SavedLook } from '../../../../shared/types.ts';
import { hasAI, needBudget } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import {
  type KeptBoard,
  type KeptPin,
  keepBoard,
  keptBoard,
} from '../../../core/store/kept-board.ts';
import { Fail, type Store } from '../../../core/store.ts';
import { describeTaste, PICTURES_AT_ONCE, seeLooks } from './board.agent.ts';
import { withBoardLoves, withoutBoard } from './board-loves.ts';
import {
  type BoardPage,
  fetchPinPicture,
  findBoard,
  isNewer,
  type Pin,
  readBoardPage,
  stillThere,
} from './pinterest.ts';

const READ = 'board.read';
const MOST_LOOKS = 100;
const A_DAY = 22 * HOUR;

const queueReading = ({ jobs }: Dresser) => jobs.add(READ, {}, { key: READ });

/* ---------- following ---------- */
/** Takes back all that was learned from the board. */
function forgetTaste(store: Store) {
  const { board: _, ...look } = store.settings().look;
  store.setSettings({ look: { ...look, rules: withoutBoard(look.rules) } });
}

/** Follows this board instead of the one before. Fails when it is not there, so that nobody waits for nothing. */
export async function followBoard(dresser: Dresser, link: string) {
  const { store } = dresser;
  const url = await findBoard(link);
  const { name } = await readBoardPage(url);
  const changed = store.change(() => {
    forgetTaste(store);
    keepBoard(store, {
      url,
      name,
      reading: true,
      since: Date.now(),
      pins: [],
      loves: [],
      refused: [],
      learned: false,
    });
  }, 'Following');
  queueReading(dresser);
  return changed;
}
export function unfollowBoard({ store, jobs }: Dresser) {
  jobs.cancel(READ);
  return store.change(() => {
    forgetTaste(store);
    keepBoard(store, null);
  }, 'Unfollowed');
}
/** Looks for new pins now instead of tomorrow. */
export function readBoardNow(dresser: Dresser) {
  const { store, jobs } = dresser;
  const board = keptBoard(store);
  if (!board) {
    throw new Fail(404, 'no_board', 'No board is followed.');
  }
  if (jobs.open(READ).length) {
    throw new Fail(409, 'busy', 'Dresser is already on it.');
  }
  const changed = store.change(() => keepBoard(store, { ...board, reading: true }));
  queueReading(dresser);
  return changed;
}
/** The picture of one look, straight from Pinterest. */
export async function pictureOfLook({ store }: Dresser, id: string) {
  const pin = keptBoard(store)?.pins.find(one => one.id === id);
  if (!pin) {
    throw new Fail(404, 'not_found', 'This look is not here any more.');
  }
  return fetchPinPicture(pin.image);
}

/* ---------- reading ---------- */
/** While it was read, the board was let go or changed for another one. */
class Unfollowed extends Error {}

/** Changes the board that was followed at `since`. */
function update({ store }: Dresser, since: number, change: (board: KeptBoard) => KeptBoard) {
  store.change(() => {
    const board = keptBoard(store);
    if (board?.since !== since) {
      throw new Unfollowed();
    }
    keepBoard(store, change(board));
  });
}

const newestFirst = (one: Pin, other: Pin) => (isNewer(one.id, other.id) ? -1 : 1);
/** The looks that are kept: all that Pinterest shows now, in the order of the board, and then the newest others. Who arranges a board by hand can have old pins on top. If one of those made no room for itself, it would be read and paid for again every day. */
function mostRecent(pins: KeptPin[], page: BoardPage): KeptPin[] {
  const shown = page.pins.flatMap(({ id }) => pins.find(pin => pin.id === id) ?? []);
  const others = pins.filter(pin => !shown.includes(pin)).sort(newestFirst);
  return [...shown, ...others].slice(0, MOST_LOOKS);
}

const NO_CLOTHES = { style: 'casual', about: '', pieces: [] } satisfies Partial<SavedLook>;

/** Null when it is gone or not a picture. Trying again would not help then. */
async function openPicture({ image }: Pin): Promise<Buffer | null> {
  try {
    const { body } = await fetchPinPicture(image);
    await sharp(body).metadata();
    return body;
  } catch (error) {
    if (error instanceof Fail && error.code === 'board_away') {
      throw error;
    }
    return null;
  }
}

async function readPins(dresser: Dresser, pins: Pin[]): Promise<KeptPin[]> {
  const pictures = await Promise.all(pins.map(openPicture));
  const shown = pictures.filter(picture => picture !== null);
  const looks = shown.length ? await seeLooks(dresser, shown) : [];
  return pins.map((pin, index) => ({
    ...pin,
    ...((pictures[index] && looks.shift()) || NO_CLOTHES),
  }));
}

/** Words and likes for the profile, from all looks of the board together. */
async function learnTaste(dresser: Dresser, since: number, looks: SavedLook[]) {
  const { store } = dresser;
  const taste = looks.length ? await describeTaste(dresser, looks) : null;
  update(dresser, since, board => {
    const { board: _, ...look } = store.settings().look;
    const { rules, loves, refused } = withBoardLoves(look.rules ?? [], looks, board);
    store.setSettings({
      look: {
        ...look,
        rules,
        ...(taste?.words && { board: { ...taste, at: Date.now(), pictures: looks.length } }),
      },
    });
    return { ...board, loves, refused, learned: true };
  });
}

/** Null when it cannot be read now. What was learned from it stays: it may be back tomorrow. */
async function openBoard(dresser: Dresser, { url, since }: KeptBoard): Promise<BoardPage | null> {
  try {
    return await readBoardPage(url);
  } catch (error) {
    const problem = error instanceof Fail && error.code === 'board_gone' ? 'gone' : 'away';
    update(dresser, since, board => ({ ...board, checked: Date.now(), problem }));
    return null;
  }
}

async function readNewPins(dresser: Dresser, before: KeptBoard) {
  const { since } = before;
  const page = await openBoard(dresser, before);
  if (!page) {
    return;
  }
  update(dresser, since, ({ problem: _, ...board }) => {
    const pins = stillThere(board.pins, page);
    return {
      ...board,
      name: page.name,
      checked: Date.now(),
      pins,
      learned: board.learned && pins.length === board.pins.length,
    };
  });
  const known = new Set(before.pins.map(pin => pin.id));
  const fresh = page.pins.filter(pin => !known.has(pin.id));
  for (let start = 0; start < fresh.length; start += PICTURES_AT_ONCE) {
    needBudget(dresser);
    const read = await readPins(dresser, fresh.slice(start, start + PICTURES_AT_ONCE));
    // kept at once, so that nothing is paid for twice when the rest fails
    update(dresser, since, board => ({
      ...board,
      pins: mostRecent([...board.pins, ...read], page),
      learned: false,
    }));
  }
  const after = keptBoard(dresser.store);
  if (after && !after.learned) {
    const looks = after.pins.filter(pin => pin.pieces.length > 0);
    await learnTaste(dresser, since, looks);
  }
}

/** `problem`: it stopped before the end. */
function endReading({ store }: Dresser, problem?: 'away') {
  const board = keptBoard(store);
  if (board) {
    const { reading: _, ...rest } = board;
    store.change(() => keepBoard(store, { ...rest, ...(problem && { problem }) }));
  }
}

/** Reads the board that is followed. When that changes on the way, it goes on with the new one. */
async function readBoard(dresser: Dresser) {
  for (let board = keptBoard(dresser.store); board; board = keptBoard(dresser.store)) {
    try {
      await readNewPins(dresser, board);
      return endReading(dresser);
    } catch (error) {
      if (!(error instanceof Unfollowed)) {
        throw error;
      }
    }
  }
}

const WORTH_ANOTHER_TRY = ['ai_down', 'board_away'];
const asFinal = (error: unknown) =>
  error instanceof Fail && !WORTH_ANOTHER_TRY.includes(error.code)
    ? Object.assign(error, { final: true })
    : error;

function queueDailyReading(dresser: Dresser) {
  const board = keptBoard(dresser.store);
  const isDue = board && (board.reading || Date.now() - (board.checked ?? 0) > A_DAY);
  if (isDue && hasAI() && !dresser.jobs.open(READ).length) {
    queueReading(dresser);
  }
}

export function boardJobs(dresser: Dresser) {
  dresser.jobs.on(
    READ,
    () =>
      readBoard(dresser).catch(error => {
        throw asFinal(error);
      }),
    { tries: 2, lane: 'look', dead: () => endReading(dresser, 'away') },
  );
  dresser.jobs.every(HOUR, () => queueDailyReading(dresser), 20_000);
}
