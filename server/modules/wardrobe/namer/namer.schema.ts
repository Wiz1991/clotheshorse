// What the model gives back for each garment.
import { z } from 'zod';

export const wordings = z.object({
  garments: z.array(
    z.object({ n: z.number().int(), name: z.string().nullable(), colour: z.string().nullable() }),
  ),
});
