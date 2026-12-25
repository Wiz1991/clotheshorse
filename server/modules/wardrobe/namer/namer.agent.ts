// Puts names and colours from shops into the language of the person.
import { type Language, languageName } from '../../../../shared/languages.ts';
import { cap } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';
import { defineAgent } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { namerPrompt, namerQuestion } from './namer.prompt.ts';
import { wordings } from './namer.schema.ts';

export interface ToWord {
  type?: GarmentType;
  name?: string;
  colour?: string;
}
interface Question {
  garments: ToWord[];
  language: Language;
}
const LONGEST = { name: 120, colour: 60 };

const namer = defineAgent({
  name: 'words',
  job: 'words',
  instructions: ({ language }: Question) => namerPrompt(languageName(language)),
  prompt: ({ garments }: Question) => ({ text: namerQuestion(garments) }),
  output: wordings,
  limits: { usd: 0.1, steps: 2 },
});

/** The same garments in the same order. What the model leaves out stays as it was. */
export async function wordGarments(
  dresser: Dresser,
  garments: ToWord[],
  language: Language,
): Promise<ToWord[]> {
  const answer = await namer.run(dresser, { garments, language });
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
