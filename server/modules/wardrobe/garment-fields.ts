// The fields of a garment that a request may set, and a garment with nothing filled in.
import { z } from 'zod';
import { CARE_RULE_NAMES } from '../../../shared/care-rules.ts';
import { isKept, NOT_KEPT } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { id } from '../../core/store.ts';
import {
  centimetres,
  currencyCode,
  GARMENT_TYPES,
  hexColour,
  number,
  occasion,
  pattern,
  text,
} from './input.ts';

const webAddress = z
  .string()
  .url()
  .refine(address => /^https?:/.test(address))
  .or(z.literal(''));
const pictureId = z.string().regex(/^m[\w-]{6,40}$/);
const texture = z.enum([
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
]);
const measurements = z
  .object({
    chest: centimetres,
    shoulder: centimetres,
    length: centimetres,
    sleeve: centimetres,
    waist: centimetres,
    hip: centimetres,
    rise: centimetres,
    inseam: centimetres,
    hem: centimetres,
  })
  .partial();
const material = z.object({ fibre: text(40).min(1), pct: number.min(0).max(100) });
const care = z.object({
  wash: z.enum(['machine', 'wool', 'hand', 'dryclean', 'wipe']),
  temp: number.min(0).max(95).optional(),
  mild: z.boolean().optional(),
  tumble: z.boolean().optional(),
  heat: z.union([z.literal(1), z.literal(2)]).optional(),
  iron: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  bleach: z.boolean(),
});
const photos = z
  .object({
    front: pictureId,
    back: pictureId,
    texture: pictureId,
    label: pictureId,
    labelMore: z.array(pictureId).max(5),
    more: z.array(pictureId).max(12),
    cut: pictureId,
    flat: pictureId.nullable(),
    shop: pictureId,
    shown: z.enum(['flat', 'cut', 'shop', 'front']),
  })
  .partial();
/** Where each fact about the garment came from. */
const sources = z.partialRecord(
  z.enum([
    'name',
    'brand',
    'type',
    'colour',
    'comp',
    'care',
    'careRules',
    'origin',
    'size',
    'price',
    'fit',
    'code',
    'look',
    'styles',
  ]),
  z.enum(['label', 'shop', 'order', 'receipt', 'photo', 'you', 'guess']),
);

export const itemPatch = z
  .object({
    type: z.enum(GARMENT_TYPES, {
      error: issue => (isKept({ type: String(issue.input) }) ? undefined : NOT_KEPT),
    }),
    name: text(120),
    brand: text(60),
    colour: text(60),
    hex: hexColour,
    pattern,
    texture,
    size: text(40),
    comp: z.array(material).max(12),
    care: care.nullable(),
    careRules: z.array(z.enum(CARE_RULE_NAMES)).max(CARE_RULE_NAMES.length).nullable(),
    origin: text(60).nullable(),
    fit: measurements.nullable(),
    code: text(60),
    price: number.min(0).max(1e6).nullable(),
    currency: currencyCode,
    store: text(80),
    url: webAddress,
    bought: number.nullable(),
    f: number.min(1).max(5).nullable(),
    warm: number.min(0).max(3).nullable(),
    after: z.enum(['laundry', 'worn', 'wardrobe']).nullable(),
    rain: z.boolean(),
    home: z.boolean(),
    sport: z.boolean(),
    tags: z.array(text(40).min(1)).max(30),
    look: text(300).nullable(),
    calls: z.array(text(60).min(1)).max(12).nullable(),
    styles: z.array(occasion).max(5).nullable(),
    notes: text(2000),
    status: z.enum(['ready', 'basket', 'away', 'repair']),
    wears: z.number().int().min(0).max(999),
    photos,
    src: sources,
  })
  .partial();
export type ItemPatch = z.infer<typeof itemPatch>;

export const blank = (now = Date.now()): Item => ({
  id: id('i'),
  type: 'tee',
  name: '',
  brand: '',
  colour: '',
  hex: '#8a8d94',
  pattern: 'plain',
  texture: 'jersey',
  size: '',
  comp: [],
  tags: [],
  status: 'ready',
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: now,
  updated: now,
});
