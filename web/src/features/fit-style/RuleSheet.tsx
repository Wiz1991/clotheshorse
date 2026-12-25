import { useState } from 'react';
import { ruleName as nameRule, TONES } from '../../../../shared/stylist.ts';
import type { GarmentType, Slot, Tone } from '../../../../shared/types.ts';
import { type Cut, type Pattern, type StyleRule } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { type Choice, type ChoiceGroup, ChoiceSelect } from '../../components/ui/ChoiceSelect.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { groupTypes } from '../../lib/group-types.ts';
import { useLook } from './use-look.ts';

const ANY = 'any';

/** A kind of clothes is written as "slot:top", one type as "type:shirt". */
interface RuleFields {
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
function useRuleDraft(onSaved: () => void) {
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

const ANYTHING: Choice = [ANY, 'Any'];
const TONE_CHOICES: Choice[] = [
  ANYTHING,
  ...(Object.keys(TONES) as Tone[]).map((tone): Choice => [tone, TONES[tone].name]),
];
const CUT_CHOICES: Choice[] = [
  ANYTHING,
  ['slim', 'Slim'],
  ['straight', 'Straight'],
  ['wide', 'Wide'],
];
const PATTERN_CHOICES: Choice[] = [
  ANYTHING,
  ['plain', 'Plain'],
  ['stripe', 'Stripes'],
  ['check', 'Checks'],
  ['print', 'Prints'],
  ['colourblock', 'Colour block'],
];
const SLOTS: Slot[] = ['top', 'mid', 'outer', 'bottom', 'full', 'shoes', 'extra'];
const CLOTHES_CHOICES = groupTypes(SLOTS).map(
  ([name, types], index): ChoiceGroup => [
    name,
    [
      [`slot:${SLOTS[index]}`, `All ${name.toLowerCase()}`],
      ...types.map(([type, label]): Choice => [`type:${type}`, label]),
    ],
  ],
);

const FIELDS: {
  name: keyof RuleFields;
  label: string;
  options: Choice[];
  groups?: ChoiceGroup[];
}[] = [
  { name: 'clothes', label: 'Type', options: [ANYTHING], groups: CLOTHES_CHOICES },
  { name: 'tone', label: 'Colour', options: TONE_CHOICES },
  { name: 'cut', label: 'Cut', options: CUT_CHOICES },
  { name: 'pattern', label: 'Pattern', options: PATTERN_CHOICES },
];

export function RuleSheet({ close }: { close: () => void }) {
  const { say, setSay, fields, setField, name, add } = useRuleDraft(close);
  return (
    <Sheet title="Add like or dislike" close={close}>
      <SegmentedControl
        label="Like or dislike"
        value={say}
        onChange={setSay}
        options={[
          ['never', 'Never'],
          ['love', 'More of this'],
        ]}
      />
      <div className="grid grid-cols-2 gap-4">
        {FIELDS.map(({ name: field, label, ...choices }) => (
          <label key={field} className="grid gap-1.5 text-sm">
            {label}
            <ChoiceSelect
              aria-label={label}
              value={fields[field]}
              onChange={value => setField(field, value)}
              {...choices}
            />
          </label>
        ))}
      </div>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">{name}</p>
        <Button disabled={!name} onClick={add}>
          Add
        </Button>
      </div>
    </Sheet>
  );
}
