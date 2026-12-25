import { z } from 'zod';
import { OCCASIONS, TYPES } from '../../../../shared/logic.ts';
import type { Occasion } from '../../../../shared/types.ts';

const Piece = z.object({
  type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]),
  colour: z.string(),
  hex: z.string(),
  pattern: z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']),
  cut: z.enum(['slim', 'straight', 'wide']).nullable(),
});
export type SeenPiece = z.infer<typeof Piece>;

export const SeenLooks = z.object({
  looks: z.array(
    z.object({
      n: z.number().int(),
      style: z.enum(OCCASIONS as [Occasion, ...Occasion[]]),
      about: z.string(),
      pieces: z.array(Piece),
    }),
  ),
});

export const Taste = z.object({ words: z.string(), onYou: z.array(z.string()) });
