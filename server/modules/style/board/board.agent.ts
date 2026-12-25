// Reads the pictures of a board: what is worn in each, and what all of them say about somebody's taste.

import { z } from 'zod';
import { OCCASIONS, slot, TYPES } from '../../../../shared/logic.ts';
import { profileInWords } from '../../../../shared/profile.ts';
import type { Advice, LookPiece, SavedLook } from '../../../../shared/types.ts';
import { type Occasion } from '../../../../shared/types.ts';
import { defineAgent, quoted } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { contactSheet } from '../../shop/finds/contact-sheet.ts';
import { DESCRIBE_TASTE, SEE_LOOKS } from './board.prompt.ts';

const Piece = z.object({
  type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]),
  colour: z.string(),
  hex: z.string(),
  pattern: z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']),
  cut: z.enum(['slim', 'straight', 'wide']).nullable(),
});
type SeenPiece = z.infer<typeof Piece>;

const SeenLooks = z.object({
  looks: z.array(
    z.object({
      n: z.number().int(),
      style: z.enum(OCCASIONS as [Occasion, ...Occasion[]]),
      about: z.string(),
      pieces: z.array(Piece),
    }),
  ),
});

const Taste = z.object({ words: z.string(), onYou: z.array(z.string()) });

/** So few on one sheet that a collar can still be seen. */
export const PICTURES_AT_ONCE = 6;
const LARGE_CELL = 520;
const MOST_PIECES = 9;
const LOOKS_IN_WORDS = 60;

const tidy = (text: string, longest: number) => text.replace(/\s+/g, ' ').trim().slice(0, longest);

/* ---------- what is worn in each picture ---------- */
const lookReader = defineAgent({
  name: 'style:board',
  job: 'look',
  instructions: SEE_LOOKS,
  prompt: ({ sheet, count }: { sheet: Buffer; count: number }) => ({
    images: [sheet],
    text: `There ${count === 1 ? 'is 1 picture' : `are ${count} pictures`} on this sheet.`,
  }),
  output: SeenLooks,
  maxTokens: 6000,
  mostSteps: 2,
});

/** One of each kind, and only with a colour that can be compared. */
function tidyPieces(seen: SeenPiece[]): LookPiece[] {
  const pieces = new Map<string, LookPiece>();
  for (const { type, colour, hex, pattern, cut } of seen) {
    if (/^#[0-9a-f]{6}$/i.test(hex) && slot({ type }) !== 'base' && !pieces.has(type)) {
      pieces.set(type, {
        type,
        colour: tidy(colour, 40),
        hex: hex.toLowerCase(),
        pattern,
        ...(cut && { cut }),
      });
    }
  }
  return [...pieces.values()].slice(0, MOST_PIECES);
}

/** What is worn in each picture, in the same order. Without pieces when there are no clothes in it. */
export async function seeLooks(
  dresser: Dresser,
  pictures: Buffer[],
): Promise<Omit<SavedLook, 'id'>[]> {
  const sheet = await contactSheet(pictures, LARGE_CELL);
  const { looks } = await lookReader.run(dresser, { sheet, count: pictures.length });
  return pictures.map((_, index) => {
    const seen = looks.find(({ n }) => n === index + 1);
    return {
      style: seen?.style ?? 'casual',
      about: tidy(seen?.about ?? '', 120),
      pieces: tidyPieces(seen?.pieces ?? []),
    };
  });
}

/* ---------- what they have in common ---------- */
const inWords = ({ style, about, pieces }: SavedLook) => {
  const worn = pieces.map(({ type, colour, pattern, cut }) =>
    [cut, pattern !== 'plain' && pattern, colour, TYPES[type].label.toLowerCase()]
      .filter(Boolean)
      .join(' '),
  );
  return `${style}: ${about ? `${about}. ` : ''}${worn.join(', ')}`;
};

const tasteWriter = defineAgent({
  name: 'style:board-taste',
  job: 'look',
  instructions: DESCRIBE_TASTE,
  prompt: ({ looks, profile }: { looks: SavedLook[]; profile: string }) => ({
    text: [
      `The looks:\n${quoted('looks', looks.map(inWords).join('\n'))}`,
      profile && `About the client:\n${quoted('client', profile)}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  }),
  output: Taste,
  maxTokens: 2000,
  mostSteps: 2,
});

export async function describeTaste(dresser: Dresser, looks: SavedLook[]) {
  const { store } = dresser;
  const settings = store.settings();
  const profile = profileInWords({
    // what was read from pictures before is not a fact about the person
    settings: { ...settings, look: { ...settings.look, liked: undefined, board: undefined } },
    items: store.all('item'),
    advice: store.kv<Advice>('advice') ?? undefined,
  });
  const { words, onYou } = await tasteWriter.run(dresser, {
    looks: looks.slice(0, LOOKS_IN_WORDS),
    profile,
  });
  return {
    words: tidy(words, 500),
    onYou: onYou
      .map(phrase => tidy(phrase, 90).replace(/\.$/, ''))
      .filter(Boolean)
      .slice(0, 4),
  };
}
