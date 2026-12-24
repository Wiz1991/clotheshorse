import { z } from 'zod';
import { TYPES } from '../../../../shared/logic.ts';
import { TONES } from '../../../../shared/stylist.ts';

const Love = z.object({
  type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]).nullable(),
  tone: z.enum(Object.keys(TONES) as [keyof typeof TONES]).nullable(),
  cut: z.enum(['slim', 'straight', 'wide']).nullable(),
  pattern: z.enum(['stripe', 'check', 'print', 'colourblock']).nullable(),
});
export const LikedReply = z.object({
  words: z.string(),
  onYou: z.array(z.string()),
  loves: z.array(Love),
});
export type Love = z.infer<typeof Love>;
