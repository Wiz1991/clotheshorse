import { z } from 'zod';

export const StyleReply = z.object({
  summary: z.string(),
  likes: z.array(z.string()),
  avoids: z.array(z.string()),
});

export const SearchReply = z.object({
  offers: z.array(
    z.object({
      want: z.number().int(),
      title: z.string(),
      url: z.string(),
      price: z.number().nullable(),
      currency: z.string().nullable(),
    }),
  ),
});
export type Offer = z.infer<typeof SearchReply>['offers'][number];

export const VERDICTS = ['belongs', 'possible', 'no'] as const;
export type Verdict = (typeof VERDICTS)[number];
export const CompareReply = z.object({
  pieces: z.array(
    z.object({ number: z.number().int(), verdict: z.enum(VERDICTS), reason: z.string() }),
  ),
});
