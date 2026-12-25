// What the model that searches the web gives back.
import { z } from 'zod';

const match = z.object({
  name: z.string().max(200),
  brand: z.string().max(80).nullable(),
  url: z.string(),
  image: z.string().nullable(),
  price: z.number().nullable(),
  currency: z.string().max(3).nullable(),
  colour: z.string().max(60).nullable(),
  code: z.string().max(40).nullable(),
  composition: z.string().max(600).nullable(),
  why: z.string().max(160),
});
export type FoundMatch = z.infer<typeof match>;
export const matches = z.object({ matches: z.array(match).max(8) });
