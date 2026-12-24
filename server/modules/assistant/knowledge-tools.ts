// Looks things up for an answer: a garment, the laundry, the machine and its manual, what was worn, the person, what they want. Nothing here changes anything.
import { z } from 'zod';
import { Fail } from '../../core/store.ts';
import { askManual } from '../laundry/manual-pages.ts';
import { describePerson, describeWanted, describeWhole, describeWorn } from './knowledge.ts';
import { describeLaundry, describeMachine } from './laundry-facts.ts';
import { type Kit, make, nil, state, type Turn, text } from './turn.ts';

const WhichMachine = nil(z.enum(['machine', 'dryer'])).describe(
  'machine: the washing machine, and what is meant when they do not say',
);
const MISSING = {
  none: 'There is no manual on file. They choose the model on the Laundry page.',
  pictures: 'The manual is a scan without words, so it cannot be searched.',
  nothing: 'No page speaks about that. Try other words, in the language of the manual too.',
};

const garmentDetails = (turn: Turn) =>
  make(
    turn,
    'Everything on file about garments whose ids you know: material, care, size and fit, price, where it is, when it was worn.',
    z.object({ ids: z.array(text(60)).min(1).max(8) }),
    ({ ids }) => {
      const now = state(turn);
      const items = now.items.filter(item => ids.includes(item.id));
      if (!items.length) {
        throw new Fail(404, 'not_found', 'That is not in the wardrobe.');
      }
      return { garments: items.map(item => describeWhole(now, item)) };
    },
  );

const machineManual = (turn: Turn) =>
  make(
    turn,
    'Look something up in the manual of their own machine: an error code, a symbol, the drawer, cleaning the filter, a programme. Answers with the pages that speak about it. Tell them the page number.',
    z.object({
      question: text(200).describe('The words that stand on the page: "E18 drain pump filter"'),
      which: WhichMachine,
    }),
    async ({ question, which }) => {
      turn.step('Reading the manual');
      const answer = await askManual(turn.r, question, which ?? 'machine');
      return 'missing' in answer ? { error: MISSING[answer.missing] } : answer;
    },
  );

export const knowledgeKit: Kit = turn => ({
  garment_details: garmentDetails(turn),
  laundry: make(
    turn,
    'The laundry: the loads that wait and what is in each, what to select on the machine and how to dry it, what is running, and what has to be washed by when.',
    z.object({}),
    () => {
      turn.step('Checking the laundry');
      return describeLaundry(state(turn));
    },
  ),
  machine: make(
    turn,
    'Their own washing machine or dryer: every programme with temperatures, spin, load and time, the drawer and the warnings from the manual.',
    z.object({ which: WhichMachine }),
    ({ which }) => describeMachine(state(turn), which ?? 'machine'),
  ),
  machine_manual: machineManual(turn),
  worn_before: make(
    turn,
    'What was worn on which day, up to 60 days back. With an id only the days of that garment.',
    z.object({ days: z.number().int().min(1).max(60), garment: nil(text(60)) }),
    ({ days, garment }) => describeWorn(state(turn), days, garment ?? undefined),
  ),
  about_me: make(
    turn,
    'The person: their style profile (what they like and never wear, build, colouring, what suits them), sizes, measurements, home clothes and wash days.',
    z.object({}),
    () => describePerson(state(turn)),
  ),
  wanted: make(
    turn,
    'What they want to buy: prices being watched and saved finds.',
    z.object({}),
    () => describeWanted(state(turn)),
  ),
});
