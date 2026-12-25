// What dresser.json in a backup looks like.
import { z } from 'zod';
import { LANGUAGES } from '../../../../shared/languages.ts';
import { TYPES } from '../../../../shared/logic.ts';
import { LONGEST_MEMORY, MOST_MEMORIES } from '../../assistant/memory.ts';
import { LIMITS } from './common.ts';
import {
  anything,
  occasion,
  pictureId,
  RECORDS,
  recordId,
  recordIds,
  text,
  time,
  webAddress,
} from './records.ts';

const list = <T extends z.ZodType>(entry: T) => z.array(entry).max(200_000).default([]);

const machineOnFile = z.looseObject({
  brand: text,
  model: text,
  spins: z.array(z.number()).max(30),
  drawer: z.looseObject({}),
  programmes: z
    .array(
      z.looseObject({
        id: text,
        name: text,
        use: z.enum(['wash', 'dry', 'washdry', 'other']),
        fabrics: z.array(z.string().max(20)).max(20),
        action: z.enum(['normal', 'mild', 'verymild']),
        temps: z.array(z.number()).max(20),
        unsure: z.array(z.string().max(20)).max(10),
        level: z.enum(['iron', 'cupboard', 'extra', 'time']).optional(),
        by: z.enum(['manual', 'you', 'example']),
      }),
    )
    .max(80),
  notes: z.array(z.looseObject({ text })).max(20),
  manual: z.looseObject({ title: text, url: webAddress.optional() }).optional(),
  at: time,
});

/** The followed Pinterest board, see kept-board.ts. */
const followedBoard = z.object({
  url: z.string().regex(/^https:\/\/www\.pinterest\.com\/[^/?#\s]{1,100}\/[^/?#\s]{1,200}\/$/),
  name: z.string().max(100),
  since: time,
  checked: time.optional(),
  problem: z.enum(['gone', 'away']).optional(),
  pins: z
    .array(
      z.object({
        id: z.string().regex(/^\d{1,30}$/),
        image: webAddress,
        style: occasion,
        about: text,
        pieces: z
          .array(
            z.object({
              type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]),
              colour: text,
              hex: z.string().regex(/^#[0-9a-f]{6}$/i),
              pattern: z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']),
              cut: z.enum(['slim', 'straight', 'wide']).optional(),
            }),
          )
          .max(20),
      }),
    )
    .max(200),
  loves: z.array(text).max(100),
  refused: z.array(text).max(100),
  learned: z.boolean(),
});

export const backupFormat = z.object({
  format: z.literal('dresser'),
  version: z.literal(1),
  made: time,
  settings: z
    .looseObject({
      name: text,
      place: z.object({ name: text, lat: z.number(), lon: z.number() }),
      country: z.string().regex(/^[A-Z]{2}$/),
      currency: z.string().regex(/^[A-Z]{3}$/),
      language: z.enum(LANGUAGES),
      dept: z.enum(['men', 'women', 'any']),
      dryer: z.boolean(),
      // before there could be several; settings() takes it over
      washDay: z.number().int().min(0).max(6).nullable(),
      washDays: z.array(z.number().int().min(0).max(6)).max(7),
      warm: z.number(),
      homeSet: recordIds,
      body: anything,
      look: anything,
      likes: z.record(z.string(), z.number()),
      sizes: z.record(z.string(), text),
      shops: z.array(text),
      mailShops: z.array(text),
      dealsEvery: z.enum(['never', 'daily', 'weekly']),
      mailEvery: z.enum(['never', 'daily', 'weekly']),
      notifyAt: z.number().int().min(0).max(23),
      morning: z.boolean(),
      onboarded: z.boolean(),
      adultConfirmed: z.boolean(),
      flatAuto: z.boolean(),
      fitAuto: z.boolean(),
      models: z.record(z.string(), text),
    })
    .partial(),
  day: z
    .array(
      z.looseObject({
        id: recordId,
        at: time,
        occ: occasion,
        ids: recordIds,
        did: z.record(recordId, z.enum(['again', 'worn', 'basket', 'washing'])),
      }),
    )
    .max(50)
    .nullish(),
  again: recordIds.nullish(),
  skips: z.record(z.string().max(200), z.array(time).max(2)).nullish(),
  homeAt: time.nullish(),
  machine: machineOnFile.nullish(),
  dryer: machineOnFile.nullish(),
  findsStyle: z
    .object({
      at: time,
      summary: text,
      likes: z.array(text).max(20),
      avoids: z.array(text).max(20),
      pieces: recordIds,
      corrected: text.optional(),
    })
    .nullish(),
  forgotten: z.record(z.string().max(80), time).nullish(),
  board: followedBoard.nullish(),
  memories: z
    .array(z.object({ id: recordId, text: z.string().max(LONGEST_MEMORY), at: time }))
    .max(MOST_MEMORIES)
    .nullish(),
  docs: z.object({
    item: list(RECORDS.item),
    plan: list(RECORDS.plan),
    outfit: list(RECORDS.outfit),
    trip: list(RECORDS.trip),
    draft: list(RECORDS.draft),
    flatlay: list(RECORDS.flatlay),
    tryon: list(RECORDS.tryon),
    deal: list(RECORDS.deal),
    watch: list(RECORDS.watch),
    bodyphoto: list(RECORDS.bodyphoto),
  }),
  log: list(z.looseObject({ id: recordId, at: time, ids: recordIds, occ: occasion })),
  seen: list(z.tuple([z.string().max(1000), time])),
  spend: list(z.object({ at: time, what: text, usd: z.number().min(0) })),
  media: list(
    z.object({
      id: pictureId,
      kind: z.string().max(40),
      mime: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      w: z.number().int().min(1).max(20000),
      h: z.number().int().min(1).max(20000),
      bytes: z.number().int().min(1).max(LIMITS.picture),
      created: time,
    }),
  ),
});
export type Backup = z.infer<typeof backupFormat>;
