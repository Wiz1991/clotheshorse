// What somebody's style looks like, read from the pictures of the clothes they wear most, and kept until those clothes change.
import sharp from 'sharp';
import { slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { ask } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { contactSheet } from './contact-sheet.ts';
import { DESCRIBE_STYLE } from './finds.prompt.ts';
import { StyleReply } from './finds.schema.ts';

export const STYLE = 'finds:style';
const MOST_PIECES = 40;
/** With fewer pictures than this there is no style to see. */
export const FEWEST_PIECES = 5;
/** So many other pieces among the most worn, and it is time to look again. */
const CHANGES = 5;

export interface SeenStyle {
  at: number;
  summary: string;
  likes: string[];
  avoids: string[];
  /** The pieces it was read from. */
  pieces: string[];
  /** In the person's own words. Then nothing is read from pictures any more. */
  corrected?: string;
}

const pictureOf = ({ photos }: Item) => photos.cut ?? photos.flat ?? photos.shop ?? photos.front;

/** Pieces with a picture, the most worn first. Clothes for home and sport say little about style. */
export function mostWorn(items: Item[]): Item[] {
  return items
    .filter(item => item.status !== 'away' && !item.home && !item.sport)
    .filter(item => slot(item) !== 'base' && pictureOf(item))
    .sort((a, b) => (b.total || 0) - (a.total || 0))
    .slice(0, MOST_PIECES);
}

/** A picture that is there and can be opened, or null. One damaged file must not stop everything else. */
export async function readPicture(dresser: Dresser, id: string): Promise<Buffer | null> {
  try {
    const picture = await dresser.media.read(id);
    await sharp(picture).resize(8).toBuffer();
    return picture;
  } catch {
    return null;
  }
}

export interface NumberedSheet {
  sheet: Buffer;
  /** The pieces on the sheet: number 1 is the first. Those without a readable picture are missing. */
  shown: Item[];
}
export async function numberedSheet(
  dresser: Dresser,
  pieces: Item[],
): Promise<NumberedSheet | null> {
  const pictures: Buffer[] = [];
  const shown: Item[] = [];
  for (const piece of pieces) {
    const picture = await readPicture(dresser, pictureOf(piece)!);
    if (picture) {
      pictures.push(picture);
      shown.push(piece);
    }
  }
  return pictures.length < FEWEST_PIECES ? null : { sheet: await contactSheet(pictures), shown };
}
export const wardrobeSheet = async (dresser: Dresser, pieces: Item[]) =>
  (await numberedSheet(dresser, pieces))?.sheet ?? null;

export const savedStyle = (dresser: Dresser) => dresser.store.kv<SeenStyle>(STYLE);

export function needsAnotherLook(style: SeenStyle, pieces: Item[]): boolean {
  const known = new Set(style.pieces);
  return pieces.filter(piece => !known.has(piece.id)).length >= CHANGES;
}

/** The saved description, or a new one when the clothes have changed. Null when there is nothing to see. */
export async function readStyle(
  dresser: Dresser,
  pieces: Item[],
  sheet: Buffer | null,
): Promise<SeenStyle | null> {
  const saved = savedStyle(dresser);
  if (saved && (saved.corrected || !needsAnotherLook(saved, pieces))) {
    return saved;
  }
  if (!sheet) {
    return saved;
  }
  try {
    const reply = await ask(dresser, {
      what: 'finds:style',
      system: DESCRIBE_STYLE,
      images: [sheet],
      text: 'The numbered pictures are the clothes this person wears most. Describe their style.',
      schema: StyleReply,
      maxTokens: 3000,
    });
    const style: SeenStyle = {
      at: Date.now(),
      summary: reply.summary.trim().slice(0, 500),
      likes: reply.likes.slice(0, 7),
      avoids: reply.avoids.slice(0, 7),
      pieces: pieces.map(piece => piece.id),
    };
    dresser.store.setKv(STYLE, style);
    return style;
  } catch (error) {
    if (error instanceof Fail && error.code === 'ai_cannot') {
      return saved; // a model without eyes can still search
    }
    throw error;
  }
}

/** Replaces the description with the person's own words. Empty words bring back what the pictures say. */
export function correctStyle(dresser: Dresser, words: string | null) {
  const { store } = dresser;
  return store.change(() => {
    const style = savedStyle(dresser) ?? {
      at: 0,
      summary: '',
      likes: [],
      avoids: [],
      pieces: [],
    };
    const { corrected: _, ...seen } = style;
    store.setKv(
      STYLE,
      words ? { ...seen, at: Date.now(), corrected: words } : seen.at ? seen : null,
    );
  }, 'Changed');
}
