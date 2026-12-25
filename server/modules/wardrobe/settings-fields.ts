// The settings that a request may change.
import { z } from 'zod';
import { LANGUAGES } from '../../../shared/languages.ts';
import { TONES } from '../../../shared/stylist.ts';
import type { Tone } from '../../../shared/types.ts';
import {
  centimetres,
  currencyCode,
  GARMENT_TYPES,
  hexColour,
  itemIds,
  number,
  pattern,
  text,
} from './input.ts';

const YOUNGEST = 5;
const tone = z.enum(Object.keys(TONES) as [Tone, ...Tone[]]);
const howOften = z.enum(['never', 'daily', 'weekly']);
const seenOrSaid = z.enum(['photo', 'you']);

/** What the person never or always wants to wear. */
const styleRule = z
  .object({
    id: z.string().max(40),
    say: z.enum(['never', 'love']),
    slot: z.enum(['outer', 'mid', 'top', 'bottom', 'full', 'shoes', 'extra']).optional(),
    type: z.enum(GARMENT_TYPES).optional(),
    tone: tone.optional(),
    cut: z.enum(['slim', 'straight', 'wide']).optional(),
    pattern: pattern.optional(),
    at: number,
    from: z.enum(['pictures', 'board']).optional(),
  })
  .refine(
    rule => rule.slot || rule.type || rule.tone || rule.cut || rule.pattern,
    'Say what this is about',
  );

/** What the person looks like, for the stylist. */
const look = z
  .object({
    skin: hexColour.nullable(),
    hair: hexColour.nullable(),
    eyes: hexColour.nullable(),
    bald: z.boolean().nullable(),
    born: z
      .number()
      .int()
      .min(1900)
      .max(new Date().getFullYear() - YOUNGEST)
      .nullable(),
    seems: z.enum(['younger', 'same', 'older']).nullable(),
    build: z.enum(['slim', 'average', 'athletic', 'broad', 'full']).nullable(),
    tones: z.partialRecord(tone, z.number().min(-1).max(1)).nullable(),
    note: text(500).nullable(),
    src: z
      .object({ skin: seenOrSaid, hair: seenOrSaid, eyes: seenOrSaid, build: seenOrSaid })
      .partial(),
    rules: z.array(styleRule).max(60),
  })
  .partial();

const body = z
  .object({
    height: centimetres,
    chest: centimetres,
    waist: centimetres,
    hip: centimetres,
    shoulder: centimetres,
    arm: centimetres,
    inseam: centimetres,
    // garments that fit well, one for each part of the body
    refs: z
      .object({
        top: z.string(),
        mid: z.string(),
        outer: z.string(),
        bottom: z.string(),
        full: z.string(),
      })
      .partial(),
  })
  .partial();

export const settingsPatch = z
  .object({
    name: text(60),
    place: z.object({ name: text(80), lat: number, lon: number }).nullable(),
    country: z.string().regex(/^[A-Z]{2}$/),
    currency: currencyCode,
    language: z.enum(LANGUAGES),
    dept: z.enum(['men', 'women', 'any']),
    dryer: z.boolean(),
    washDays: z
      .array(z.number().int().min(0).max(6))
      .max(7)
      .transform(days => [...new Set(days)].sort()),
    warm: number.min(-1).max(1),
    homeSet: itemIds(8),
    body,
    look,
    sizes: z.record(text(40), text(40)),
    budget: number.min(0).nullable(),
    shops: z.array(text(80)).max(40),
    dealsEvery: howOften,
    mailEvery: howOften,
    mailShops: z.array(text(80)).max(80),
    notifyAt: z.number().int().min(0).max(23),
    ntfy: z.string().url().or(z.literal('')).nullable(),
    morning: z.boolean(),
    calendars: z.array(z.string().url()).max(5),
    onboarded: z.boolean(),
    adultConfirmed: z.boolean(),
    flatAuto: z.boolean(),
    fitAuto: z.boolean(),
  })
  .partial();
export type SettingsPatch = z.infer<typeof settingsPatch>;
