// Advice from a model: what suits the person, how their own clothes work on them, and what is worth buying.

import { z } from 'zod';
import { TYPES } from '../../../../shared/logic.ts';
import { judge, person } from '../../../../shared/stylist.ts';
import type { Advice, Item } from '../../../../shared/types.ts';
import { ask, quoted } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { mostWorn, numberedSheet, readPicture } from '../../shop/finds/style-from-pictures.ts';
import { readNewPhotos } from '../read-photos.ts';
import { GIVE_ADVICE } from './advice.prompt.ts';
import { describePerson } from './describe-person.ts';

const TEXTURES = [
  'jersey',
  'rib',
  'cable',
  'waffle',
  'cord',
  'twill',
  'denim',
  'oxford',
  'knit',
  'melange',
  'fleece',
  'leather',
  'satin',
  'linen',
] as const;
const Idea = z.object({
  type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]),
  name: z.string(),
  colour: z.string(),
  hex: z.string(),
  texture: z.enum(TEXTURES),
  pattern: z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']),
  cut: z.enum(['slim', 'straight', 'wide']).nullable(),
  dressiness: z.number(),
  fibre: z.string(),
  rain: z.boolean(),
  why: z.string(),
});
const AboutPiece = z.object({ number: z.number().int(), works: z.boolean(), text: z.string() });
const AdviceReply = z.object({
  sum: z.string(),
  suits: z.array(z.string()).optional(),
  avoid: z.array(z.string()).optional(),
  pieces: z.array(AboutPiece).optional(),
  ideas: z.array(Idea),
});
type SaidIdea = z.infer<typeof Idea>;
type SaidAboutPiece = z.infer<typeof AboutPiece>;

/** Asks for advice and keeps it. The rules have the last word on every idea. `photos` only when the person asked for that. */
export async function advise(
  dresser: Dresser,
  { photos = false }: { photos?: boolean } = {},
): Promise<Advice> {
  const { store } = dresser;
  if (photos) {
    await readWhatIsMissing(dresser);
  }
  const items = store.all('item');
  const before = store.kv<Advice>('advice');
  const ofPerson = photos ? await picturesOfPerson(dresser) : [];
  const clothes = await numberedSheet(dresser, mostWorn(items));
  const reply = await ask(dresser, {
    what: 'style',
    model: 'think',
    system: GIVE_ADVICE,
    images: [...ofPerson, ...(clothes ? [clothes.sheet] : [])],
    schema: AdviceReply,
    maxTokens: 10_000,
    text: [
      describePerson(dresser),
      sayPicturesOfPerson(ofPerson.length, before),
      clothes && 'The last picture shows the clothes they wear most, numbered.',
      'What suits this person, and what is worth buying?',
    ]
      .filter(Boolean)
      .join('\n\n'),
  });
  const now = Date.now();
  const advice: Advice = {
    at: now,
    ...suitableIdeas(dresser, items, reply.ideas, now),
    suits: phrases(reply.suits),
    avoid: phrases(reply.avoid),
    pieces: clothes ? aboutPieces(reply.pieces ?? [], clothes.shown) : [],
    ...(reply.sum.trim() && { sum: reply.sum.trim().slice(0, 600) }),
  };
  store.change(() => store.setKv('advice', advice));
  return advice;
}

/** Advice goes on without it when it does not work. */
async function readWhatIsMissing(dresser: Dresser): Promise<void> {
  try {
    await readNewPhotos(dresser);
  } catch (error) {
    dresser.log.warn({ err: error }, 'the photos of the person were not read');
  }
}
async function picturesOfPerson(dresser: Dresser): Promise<Buffer[]> {
  const pictures: Buffer[] = [];
  for (const kind of ['face', 'front'] as const) {
    const photo = dresser.store.all('bodyphoto').find(one => one.kind === kind);
    const picture = photo && (await readPicture(dresser, photo.id));
    if (picture) {
      pictures.push(picture);
    }
  }
  return pictures;
}
function sayPicturesOfPerson(count: number, before?: Advice | null): string {
  if (count) {
    return `The first ${count === 1 ? 'picture shows' : 'two pictures show'} this person.`;
  }
  return before?.sum ? `What was seen in their photos before: ${quoted('before', before.sum)}` : '';
}

/* ---------- reading the answer ---------- */
const withoutStop = (text: string, length: number) =>
  text.trim().replace(/\.$/, '').slice(0, length);
const phrases = (said: string[] = []) =>
  said
    .map(phrase => withoutStop(phrase, 60))
    .filter(Boolean)
    .slice(0, 5);

/** What was said about their own clothes, tied to the piece behind each number. */
function aboutPieces(said: SaidAboutPiece[], shown: Item[]): NonNullable<Advice['pieces']> {
  const seen = new Set<string>();
  return said
    .flatMap(({ number, works, text }) => {
      const id = shown[number - 1]?.id;
      const words = withoutStop(text, 120);
      if (!id || !words || seen.has(id)) {
        return [];
      }
      seen.add(id);
      return [{ id, works, text: words }];
    })
    .slice(0, 6);
}

const MOST_IDEAS = 6;
/** Without what the rules say does not suit this person. */
function suitableIdeas(
  { store }: Dresser,
  items: Item[],
  said: SaidIdea[],
  now: number,
): Pick<Advice, 'ideas' | 'why'> {
  const who = person(items, store.settings());
  const suitable = said
    .slice(0, 8)
    .map((idea, index) => ({ idea, item: ideaItem(idea, index, now) }))
    .filter(({ idea, item }) => isColour(idea.hex) && item.name && !judge(item, who).no)
    .slice(0, MOST_IDEAS);
  const why: Record<string, string> = {};
  for (const { idea, item } of suitable) {
    const reason = withoutStop(idea.why, 120);
    if (reason) {
      why[item.id] = reason;
    }
  }
  return { ideas: suitable.map(({ item }) => item), why };
}
const isColour = (text: string) => /^#[0-9a-f]{6}$/i.test(text);

/** An idea as a garment that nobody owns yet, so that it can be drawn and judged like one. */
function ideaItem(idea: SaidIdea, index: number, now: number): Item {
  const hex = idea.hex.toLowerCase();
  return {
    id: `advice-${now.toString(36)}-${index}`,
    type: idea.type,
    name: idea.name.trim().slice(0, 80),
    brand: '',
    colour: idea.colour.trim().slice(0, 40),
    hex,
    pattern: idea.pattern,
    texture: idea.texture,
    size: '',
    comp: idea.fibre ? [{ fibre: idea.fibre.trim().slice(0, 40), pct: 100 }] : [],
    f: Math.min(5, Math.max(1, idea.dressiness)),
    rain: idea.rain || undefined,
    tags: [],
    status: 'ready',
    wears: 0,
    total: 0,
    photos: {},
    src: {},
    created: now,
    updated: now,
    art: { type: idea.type, color: hex, ...(idea.cut && { cut: idea.cut }) },
  };
}
