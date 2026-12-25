// What a backup may hold about each kind of thing. Wide enough for backups of earlier versions, and never more than the app can bear.
import { z } from 'zod';
import { asStyle, OCCASIONS, TYPES } from '../../../../shared/logic.ts';
import type { Occasion } from '../../../../shared/types.ts';
import type { Kind } from '../../../core/store.ts';

/** What describes the wardrobe. Connections, tablets and notices belong to this server and stay out. */
export const KINDS = [
  'item',
  'plan',
  'outfit',
  'trip',
  'draft',
  'flatlay',
  'tryon',
  'deal',
  'watch',
  'bodyphoto',
] as const satisfies readonly Kind[];

export const recordId = z.string().regex(/^[\w-]{1,90}$/);
export const recordIds = z.array(recordId).max(500);
export const pictureId = z.string().regex(/^m[\w-]{6,40}$/);
export const time = z.number().finite();
export const text = z.string().max(4000);
export const anything = z.record(z.string(), z.unknown());
export const webAddress = z
  .string()
  .max(4000)
  .refine(address => address === '' || /^https?:\/\//i.test(address));
const hexColour = z.string().regex(/^#[0-9a-f]{6}$/i);
/** Also understands the names that occasions had in earlier versions. */
export const occasion = z.preprocess(
  value => (typeof value === 'string' ? asStyle(value) : value),
  z.enum(OCCASIONS as [Occasion, ...Occasion[]]),
);

export const RECORDS = {
  item: z.looseObject({
    id: recordId,
    type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]),
    name: text,
    brand: text,
    colour: text,
    hex: hexColour,
    pattern: z.string().max(20),
    texture: z.string().max(20),
    size: text,
    comp: z.array(z.looseObject({ fibre: text, pct: z.number() })).max(20),
    tags: z.array(text).max(60),
    status: z.enum(['ready', 'basket', 'washing', 'away', 'packed', 'repair']),
    wears: z.number(),
    total: z.number(),
    created: time,
    updated: time,
    url: webAddress.optional(),
    src: anything,
    photos: z
      .looseObject({
        front: pictureId,
        back: pictureId,
        texture: pictureId,
        label: pictureId,
        more: z.array(pictureId).max(20),
        cut: pictureId,
        flat: pictureId,
        shop: pictureId,
        shown: z.enum(['flat', 'cut', 'shop', 'front']),
      })
      .partial(),
    art: z
      .looseObject({
        type: z.string().max(20),
        color: hexColour,
        color2: hexColour.optional(),
        accent: hexColour.optional(),
      })
      .optional(),
  }),
  plan: z.looseObject({
    id: recordId,
    title: text,
    occ: occasion,
    at: time,
    ids: recordIds.optional(),
    source: z.enum(['you', 'calendar']),
  }),
  outfit: z.looseObject({ id: recordId, name: text, ids: recordIds, created: time }),
  trip: z.looseObject({
    id: recordId,
    place: text,
    lat: time.nullish(),
    lon: time.nullish(),
    from: time,
    days: z.number().int().min(1).max(400),
    acts: z.array(occasion).max(400),
    packed: recordIds,
  }),
  draft: z.looseObject({
    id: recordId,
    from: z.enum(['photos', 'code', 'link', 'mail', 'receipt']),
    state: z.enum(['ready', 'failed']),
    item: z.looseObject({ url: webAddress.nullish() }),
    unsure: z.array(text),
    created: time,
  }),
  flatlay: z.looseObject({
    id: recordId,
    itemId: recordId,
    state: z.enum(['ready', 'failed']),
    candidates: z.array(z.looseObject({ media: pictureId })).max(40),
    created: time,
  }),
  tryon: z.looseObject({
    id: recordId,
    ids: recordIds,
    photo: text,
    state: z.enum(['ready', 'failed']),
    media: pictureId.optional(),
    deal: recordId.optional(),
    created: time,
  }),
  deal: z.looseObject({
    id: recordId,
    title: text,
    shop: text,
    url: webAddress,
    image: text.optional(),
    price: z.number(),
    currency: z.string().max(3),
    checked: time,
    why: text,
    state: z.enum(['new', 'saved', 'hidden', 'bought']),
    verified: z.boolean(),
    item: anything.optional(),
    reasons: z.array(text).max(10).optional(),
    with: recordIds.optional(),
    tryon: recordId.optional(),
    discarded: time.optional(),
    refused: z.enum(['style', 'colour', 'fit', 'price', 'have']).optional(),
    priceConfirmed: z.boolean().optional(),
  }),
  watch: z.looseObject({
    id: recordId,
    url: webAddress,
    title: text,
    state: z.enum(['on', 'off', 'broken']),
  }),
  bodyphoto: z.looseObject({
    id: recordId,
    kind: z.enum(['front', 'threequarter', 'side', 'back', 'face', 'studio']),
    at: time,
  }),
} satisfies Record<(typeof KINDS)[number], z.ZodType>;
