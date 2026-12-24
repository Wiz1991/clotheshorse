import { z } from 'zod';
import { TYPES } from '../../../../shared/logic.ts';

const TEXTURES = [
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
] as const;
const Idea = z.object({
  type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]),
  name: z.string(),
  colour: z.string(),
  hex: z.string(),
  texture: z.enum(TEXTURES),
  pattern: z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']),
  cut: z.enum(['slim', 'straight', 'wide']).nullable(),
  dressiness: z.number(),
  fibre: z.string(),
  rain: z.boolean(),
  why: z.string(),
});
const AboutPiece = z.object({ number: z.number().int(), works: z.boolean(), text: z.string() });
export const AdviceReply = z.object({
  sum: z.string(),
  suits: z.array(z.string()).optional(),
  avoid: z.array(z.string()).optional(),
  pieces: z.array(AboutPiece).optional(),
  ideas: z.array(Idea),
});
export type SaidIdea = z.infer<typeof Idea>;
export type SaidAboutPiece = z.infer<typeof AboutPiece>;
