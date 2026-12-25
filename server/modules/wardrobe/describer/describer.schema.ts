// What the model gives back for each picture of a garment.
import { z } from 'zod';
import { OCCASIONS } from '../../../../shared/logic.ts';
import type { Occasion } from '../../../../shared/types.ts';

const words = z.array(z.string());
const labels = z.object({
  says: z.array(z.object({ text: z.string(), where: z.string().nullable() })),
  logos: words,
  shows: words,
  shade: words,
  surface: words,
  wear: words,
  details: words,
  kinds: words,
});
export type AnsweredLabels = z.infer<typeof labels>;
export const descriptions = z.object({
  garments: z.array(
    z.object({
      n: z.number().int(),
      look: z.string(),
      styles: z.array(z.enum(OCCASIONS as [Occasion, ...Occasion[]])),
      labels: labels.nullable(),
    }),
  ),
});
