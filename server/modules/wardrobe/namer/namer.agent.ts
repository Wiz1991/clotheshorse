// Puts names and colours from shops into the language of the person.

import { z } from 'zod';
import { type Language, languageName } from '../../../../shared/languages.ts';
import { cap } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';
import { ask } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { namerPrompt, namerQuestion } from './namer.prompt.ts';

// What the model gives back for each garment.

const wordings = z.object({
  garments: z.array(
    z.object({ n: z.number().int(), name: z.string().nullable(), colour: z.string().nullable() }),
  ),
});

export interface ToWord {
  type?: GarmentType;
  name?: string;
  colour?: string;
}
const LONGEST = { name: 120, colour: 60 };

/** The same garments in the same order. What the model leaves out stays as it was. */
export async function wordGarments(
  dresser: Dresser,
  garments: ToWord[],
  language: Language,
): Promise<ToWord[]> {
  const answer = await ask(dresser, {
    what: 'words',
    job: 'words',
    system: namerPrompt(languageName(language)),
    text: namerQuestion(garments),
    schema: wordings,
  });
  return garments.map((garment, index) => {
    const said = answer.garments.find(({ n }) => n === index + 1);
    const worded = (fact: 'name' | 'colour') => {
      const text = said?.[fact]?.replace(/\s+/g, ' ').trim();
      return text && text.length <= LONGEST[fact] ? cap(text) : garment[fact];
    };
    return {
      ...garment,
      ...(garment.name && { name: worded('name') }),
      ...(garment.colour && { colour: worded('colour') }),
    };
  });
}
