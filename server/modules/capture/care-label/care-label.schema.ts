// What the model is asked to give back about a care label. The newer fields may be left out, so that an answer without them still counts.
import { z } from 'zod';
import { CARE_RULE_NAMES } from '../../../../shared/care-rules.ts';

export const labelAnswer = z.object({
  /** Not used: it makes the model copy the label before it says what it means. */
  text: z.string().max(4000).nullable(),
  parts: z
    .array(
      z.object({
        part: z.enum(['shell', 'lining', 'filling', 'trim', 'other']),
        fibres: z.array(z.object({ fibre: z.string().max(40), pct: z.number() })).max(12),
      }),
    )
    .max(8),
  wash: z.enum(['machine', 'wool', 'hand', 'dryclean', 'wipe']).nullable(),
  temp: z.number().nullable(),
  bars: z.union([z.literal(0), z.literal(1), z.literal(2)]).nullable(),
  tumble: z.boolean().nullable(),
  dots: z.union([z.literal(1), z.literal(2)]).nullable(),
  iron: z.enum(['no', 'low', 'medium or high']).nullable(),
  bleach: z.boolean().nullable(),
  rules: z.array(z.enum(CARE_RULE_NAMES)).nullable(),
  size: z.string().max(40).nullable(),
  code: z.string().max(60).nullable(),
  numbers: z.array(z.string().max(40)).nullable(),
  brand: z.string().max(60).nullable(),
  maker: z.string().max(200).nullable(),
  product: z.string().max(80).nullable(),
  colour: z.string().max(60).nullable(),
  origin: z.string().max(60).nullable(),
});
export type LabelAnswer = z.infer<typeof labelAnswer>;
