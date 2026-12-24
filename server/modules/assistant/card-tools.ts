// What the assistant can put under its answer besides words: buttons to answer with, and how to set the machine. The cards carry ids, and the app draws them from what is on file.
import { z } from 'zod';
import { shortName } from '../../../shared/logic.ts';
import { dryOf, settingText, washes } from '../../../shared/washing.ts';
import { Fail, id } from '../../core/store.ts';
import { type Kit, make, nil, state, type Turn, text } from './turn.ts';

const Choice = z.object({
  label: text(60).describe('What the button says, and what is sent when it is tapped'),
  garment: nil(text(60)).describe('Id of the garment it is about, to show its picture'),
});
const Question = z.object({
  question: text(120),
  choices: z.array(Choice).min(2).max(4),
});

/** Ids that do not exist are left out, so a made-up one only costs its picture. */
const offerChoices = (turn: Turn) =>
  make(
    turn,
    'Buttons to answer with, instead of typing. For a question you really have to ask when the answer is one of a few, or to let them choose between garments after a comparison. Several questions only when all of them are needed to go on.',
    z.object({ questions: z.array(Question).min(1).max(3) }),
    ({ questions }) => {
      const owned = new Set(state(turn).items.map(item => item.id));
      turn.card({
        kind: 'choices',
        id: id('q'),
        questions: questions.map(({ question, choices }) => ({
          question,
          choices: choices.map(({ label, garment }) => ({
            label,
            ...(garment && owned.has(garment) && { item: garment }),
          })),
        })),
      });
      return { shown: true, answer_with: 'Only the question, or one sentence on what you found.' };
    },
  );

const showWash = (turn: Turn) =>
  make(
    turn,
    'Show how to wash garments on their own machine: programme, temperature, spin and drying, large under the answer. One card for each load they have to go in. Changes nothing.',
    z.object({ garments: z.array(text(60)).min(1).max(30) }),
    ({ garments }) => {
      const now = state(turn);
      const items = now.items.filter(item => garments.includes(item.id));
      if (!items.length) {
        throw new Fail(404, 'not_found', 'That is not in the wardrobe.');
      }
      const loads = washes(items, now.machine, now.settings);
      turn.card({ kind: 'wash', id: id('w'), ids: items.map(item => item.id) });
      return {
        loads: loads.map(load => ({
          garments: load.items.map(shortName),
          select: settingText(load),
          afterwards: dryOf(load),
        })),
      };
    },
  );

export const cardKit: Kit = turn => ({
  offer_choices: offerChoices(turn),
  show_wash: showWash(turn),
});
