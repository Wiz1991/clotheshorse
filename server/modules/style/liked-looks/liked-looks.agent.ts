// Pictures of looks somebody likes, turned into words and likes for their profile. The pictures are read once and not kept.
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TYPES } from '../../../../shared/logic.ts';
import { profileInWords } from '../../../../shared/profile.ts';
import { ruleName, TONES } from '../../../../shared/stylist.ts';
import type { Advice, StyleRule } from '../../../../shared/types.ts';
import { ask, quoted } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { contactSheet } from '../../shop/finds/contact-sheet.ts';
import { READ_LOOKS } from './liked-looks.prompt.ts';

const Love = z.object({
  type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]).nullable(),
  tone: z.enum(Object.keys(TONES) as [keyof typeof TONES]).nullable(),
  cut: z.enum(['slim', 'straight', 'wide']).nullable(),
  pattern: z.enum(['stripe', 'check', 'print', 'colourblock']).nullable(),
});
const LikedReply = z.object({
  words: z.string(),
  onYou: z.array(z.string()),
  loves: z.array(Love),
});
type Love = z.infer<typeof Love>;

export const MOST_PICTURES = 9;
const MOST_LOVES = 5;

const isFromPictures = (rule: StyleRule) => rule.from === 'pictures';

/** Likes for the rules behind every outfit and find. What the person said themselves stays, and is never contradicted. */
function rulesFrom(loves: Love[], own: StyleRule[]): StyleRule[] {
  const known = new Set(own.map(ruleName));
  const rules: StyleRule[] = [];
  for (const { type, tone, cut, pattern } of loves) {
    const rule: StyleRule = {
      id: randomUUID().slice(0, 12),
      say: 'love',
      at: Date.now(),
      from: 'pictures',
      ...(type && { type }),
      ...(tone && { tone }),
      ...(cut && { cut }),
      ...(pattern && { pattern }),
    };
    const name = ruleName(rule);
    if (name && !known.has(name) && rules.length < MOST_LOVES) {
      known.add(name);
      rules.push(rule);
    }
  }
  return rules;
}

const sheetOf = (pictures: Buffer[]) =>
  contactSheet(pictures).catch(() => {
    throw new Fail(
      415,
      'bad_image',
      'One of the files is not a picture this app can read. JPEG, PNG and WebP work.',
    );
  });

export async function readLikedLooks(dresser: Dresser, pictures: Buffer[]) {
  const { store } = dresser;
  const settings = store.settings();
  const before = settings.look.liked;
  const profile = profileInWords({
    // what was read from earlier pictures is given below, not as a fact about the person
    settings: { ...settings, look: { ...settings.look, liked: undefined } },
    items: store.all('item'),
    advice: store.kv<Advice>('advice') ?? undefined,
  });
  const reply = await ask(dresser, {
    what: 'style:liked',
    system: READ_LOOKS,
    images: [await sheetOf(pictures)],
    text: [
      `The numbered pictures are ${pictures.length} looks this client likes.`,
      profile && `About the client:\n${quoted('client', profile)}`,
      before && `Earlier pictures showed:\n${quoted('earlier', before.words)}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema: LikedReply,
    maxTokens: 3000,
  });
  const words = reply.words.trim().slice(0, 500);
  if (!words) {
    throw new Fail(422, 'no_clothes', 'No clothes were found in these pictures.');
  }
  return store.change(() => {
    const { look } = store.settings();
    const rules = look.rules ?? [];
    const own = rules.filter(rule => !isFromPictures(rule));
    const earlier = rules.filter(isFromPictures);
    const added = rulesFrom(reply.loves, [...own, ...earlier]);
    store.setSettings({
      look: {
        ...look,
        rules: [...own, ...[...added, ...earlier].slice(0, 2 * MOST_LOVES)],
        liked: {
          at: Date.now(),
          pictures: (before?.pictures ?? 0) + pictures.length,
          words,
          onYou: reply.onYou
            .map(phrase => phrase.trim().replace(/\.$/, '').slice(0, 90))
            .filter(Boolean)
            .slice(0, 4),
        },
      },
    });
  }, 'Added');
}

/** Takes back what was read from pictures. Likes the person added by hand stay. */
export const forgetLikedLooks = ({ store }: Dresser) =>
  store.change(() => {
    const { liked: _, ...look } = store.settings().look;
    store.setSettings({
      look: { ...look, rules: (look.rules ?? []).filter(rule => !isFromPictures(rule)) },
    });
  }, 'Deleted');
