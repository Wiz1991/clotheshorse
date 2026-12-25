// Describes garments from their pictures, in words somebody would use to point at them.

import { z } from 'zod';
import { OCCASIONS } from '../../../../shared/logic.ts';
import type { GarmentLabels, Item, Occasion } from '../../../../shared/types.ts';
import { oneLine } from '../../../../shared/words.ts';
import { defineAgent } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { DESCRIBE_PROMPT, describeQuestion } from './describer.prompt.ts';

// What the model gives back for each picture of a garment.

const words = z.array(z.string());
const labels = z.object({
  says: z.array(z.object({ text: z.string(), where: z.string().nullish() })),
  logos: words,
  shows: words,
  shade: words,
  surface: words,
  wear: words,
  details: words,
  kinds: words,
});
export type AnsweredLabels = z.infer<typeof labels>;
const descriptions = z.object({
  garments: z.array(
    z.object({
      n: z.number().int(),
      look: z.string(),
      styles: z.array(z.enum(OCCASIONS as [Occasion, ...Occasion[]])),
      labels: labels.nullish(),
    }),
  ),
});

export interface Description {
  look: string;
  styles: Occasion[];
  labels: GarmentLabels;
}
/** Stored when a garment was looked at and nothing came of it, so that it is not asked about again. */
export const NOTHING_SEEN: Description = { look: '', styles: [], labels: {} };

interface Pictured {
  item: Item;
  picture: Buffer;
}
const describer = defineAgent({
  name: 'look',
  job: 'look',
  instructions: DESCRIBE_PROMPT,
  prompt: (garments: Pictured[]) => ({
    text: describeQuestion(garments.map(({ item }) => item)),
    images: garments.map(({ picture }) => picture),
  }),
  output: descriptions,
  mostSteps: 2,
});

/** One description for each garment, in the same order. */
export async function describeGarments(
  dresser: Dresser,
  garments: Pictured[],
): Promise<Description[]> {
  const answer = await describer.run(dresser, garments);
  return garments.map((_, index) => {
    const seen = answer.garments.find(({ n }) => n === index + 1);
    if (!seen) {
      return NOTHING_SEEN;
    }
    return {
      look: oneLine(seen.look).slice(0, 220),
      styles: OCCASIONS.filter(style => seen.styles.includes(style)),
      labels: tidyLabels(seen.labels),
    };
  });
}

/* ---------- oneLine labels ---------- */
const MOST = 8;
const LISTS = ['logos', 'shows', 'shade', 'surface', 'wear', 'details', 'kinds'] as const;
/** What it is made of comes from a label or a shop, never from a picture. */
const MATERIAL =
  /\b(?:cotton|wool(?:len)?|merino|cashmere|silk|linen|polyester|nylon|viscose|acrylic|alpaca|mohair|leather|suede)\b/i;
/** "Crew neck" becomes "crew neck"; "The North Face" and "NYC" stay names. */
const lowered = (text: string) =>
  /^\p{Lu}[^\p{Lu}]*$/u.test(text) ? text[0].toLowerCase() + text.slice(1) : text;

export function tidyLabels(answer: AnsweredLabels | null | undefined): GarmentLabels {
  const labels: GarmentLabels = {};
  const says = (answer?.says ?? [])
    .map(({ text, where }) => ({ text: oneLine(text).slice(0, 80), where: oneLine(where ?? '') }))
    .filter(({ text }) => text)
    .slice(0, MOST);
  if (says.length) {
    labels.says = says.map(({ text, where }) => ({ text, ...(where && { where }) }));
  }
  for (const list of LISTS) {
    const words = (answer?.[list] ?? [])
      .map(word => (list === 'logos' ? oneLine(word) : lowered(oneLine(word))).slice(0, 60))
      .filter(word => word && (list === 'logos' || !MATERIAL.test(word)));
    if (words.length) {
      labels[list] = [...new Set(words)].slice(0, MOST);
    }
  }
  return labels;
}
