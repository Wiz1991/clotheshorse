import { z } from 'zod';
import { FABRICS } from '../machine.ts';

export const Reading = z.object({
  kg: z.number().nullable(),
  dryKg: z.number().nullable(),
  temps: z.array(z.number()).max(12),
  spins: z.array(z.number()).max(16),
  drawerMain: z.string().max(20).nullable(),
  drawerSoftener: z.string().max(20).nullable(),
  programmes: z
    .array(
      z.object({
        name: z.string().max(60),
        about: z.string().max(160).nullable(),
        washes: z.boolean(),
        dries: z.boolean(),
        dryness: z.enum(['iron', 'cupboard', 'extra', 'time']).nullable(),
        fabrics: z.array(z.enum(FABRICS)).max(8),
        special: z.enum(FABRICS).nullable(),
        action: z.enum(['normal', 'mild', 'verymild']),
        temps: z.array(z.number()).max(12),
        maxTemp: z.number().nullable(),
        maxSpin: z.number().nullable(),
        maxKg: z.number().nullable(),
        minutes: z.number().nullable(),
        quick: z.boolean(),
        softener: z.boolean().nullable(),
        page: z.number().nullable(),
      }),
    )
    .max(40),
  notes: z.array(z.object({ text: z.string().max(140), page: z.number().nullable() })).max(8),
});
export type Read = z.infer<typeof Reading>;
