import { useState } from 'react';
import { ruleName as nameRule } from '../../../../shared/stylist.ts';
import type { Cut, GarmentType, Pattern, Slot, StyleRule, Tone } from '../../../../shared/types.ts';
import { useLook } from './use-look.ts';

export const ANY = 'any';

/** A kind of clothes is written as "slot:top", one type as "type:shirt". */
export interface RuleFields {
  clothes: string;
  tone: string;
  cut: string;
  pattern: string;
}

type RuleSubject = Pick<StyleRule, 'slot' | 'type' | 'tone' | 'cut' | 'pattern'>;

const START: RuleFields = { clothes: ANY, tone: ANY, cut: ANY, pattern: ANY };

function readClothes(clothes: string): RuleSubject {
  const [group, value] = clothes.split(':');
  switch (group) {
    case 'slot':
      return { slot: value as Slot };
    case 'type':
      return { type: value as GarmentType };
    default:
      return {};
  }
}

const readSubject = ({ clothes, tone, cut, pattern }: RuleFields): RuleSubject => ({
  ...readClothes(clothes),
  ...(tone !== ANY && { tone: tone as Tone }),
  ...(cut !== ANY && { cut: cut as Cut }),
  ...(pattern !== ANY && { pattern: pattern as Pattern }),
});

/** Missing on a page without https. */
const makeId = () => crypto.randomUUID?.().slice(0, 12) ?? String(Date.now());

/** A like or dislike before it is saved. The name is empty while nothing is chosen. */
export function useRuleDraft(onSaved: () => void) {
  const { look, save } = useLook();
  const [say, setSay] = useState<StyleRule['say']>('never');
  const [fields, setFields] = useState(START);
  const subject = readSubject(fields);
  const name = nameRule(subject);
  const setField = (field: keyof RuleFields, value: string) =>
    setFields(old => ({ ...old, [field]: value }));
  const add = async () => {
    // the newest word about the same thing counts
    const others = (look.rules ?? []).filter(rule => nameRule(rule) !== name);
    const rule: StyleRule = { id: makeId(), say, at: Date.now(), ...subject };
    if (await save({ rules: [...others, rule] }, 'Added')) {
      onSaved();
    }
  };
  return { say, setSay, fields, setField, name, add };
}
