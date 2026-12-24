// The words a garment can be found by, tidied up after the model wrote them.
import { describe, expect, it } from 'vitest';
import { tidyLabels } from '../../../server/modules/wardrobe/describer/describer.agent.ts';
import type { AnsweredLabels } from '../../../server/modules/wardrobe/describer/describer.schema.ts';

const answered = (details: Partial<AnsweredLabels>): AnsweredLabels => ({
  says: [],
  logos: [],
  shows: [],
  shade: [],
  surface: [],
  wear: [],
  details: [],
  kinds: [],
  ...details,
});

describe('garment labels', () => {
  it('keeps lettering exactly as it is printed, and where', () => {
    const says = [
      { text: ' Google ', where: 'chest' },
      { text: 'NYC', where: null },
    ];
    expect(tidyLabels(answered({ says })).says).toEqual([
      { text: 'Google', where: 'chest' },
      { text: 'NYC' },
    ]);
  });
  it('writes ordinary words in lower case, once, and names as they are', () => {
    const labels = tidyLabels(
      answered({ details: ['Crew neck', 'crew  neck'], logos: ['The North Face'] }),
    );
    expect(labels).toEqual({ details: ['crew neck'], logos: ['The North Face'] });
  });
  it('leaves out materials, which a picture cannot show', () => {
    expect(tidyLabels(answered({ surface: ['Soft cotton', 'ribbed'] })).surface).toEqual([
      'ribbed',
    ]);
  });
  it('is empty when nothing was seen', () => {
    expect(tidyLabels(null)).toEqual({});
  });
});
