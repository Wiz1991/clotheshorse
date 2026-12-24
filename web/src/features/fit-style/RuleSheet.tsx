import type { ReactNode } from 'react';
import { SLOT_NAMES, TYPES } from '../../../../shared/logic.ts';
import { TONES } from '../../../../shared/stylist.ts';
import type { GarmentType, Slot, Tone } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.tsx';
import { ANY, type RuleFields, useRuleDraft } from './use-rule-draft.ts';

type Choice = [value: string, text: string];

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
const CLOTHES = SLOTS.map(slot => ({
  slot,
  name: SLOT_NAMES[slot],
  types: (Object.keys(TYPES) as GarmentType[]).filter(type => TYPES[type].slot === slot),
}));

const CLOTHES_OPTIONS = (
  <>
    <SelectItem value={ANY}>Any</SelectItem>
    {CLOTHES.map(({ slot, name, types }) => (
      <SelectGroup key={slot}>
        <SelectLabel>{name}</SelectLabel>
        <SelectItem value={`slot:${slot}`}>All {name.toLowerCase()}</SelectItem>
        {types.map(type => (
          <SelectItem key={type} value={`type:${type}`}>
            {TYPES[type].label}
          </SelectItem>
        ))}
      </SelectGroup>
    ))}
  </>
);
const toOptions = (choices: Choice[]) =>
  choices.map(([value, text]) => (
    <SelectItem key={value} value={value}>
      {text}
    </SelectItem>
  ));

const FIELDS: { name: keyof RuleFields; label: string; options: ReactNode }[] = [
  { name: 'clothes', label: 'Type', options: CLOTHES_OPTIONS },
  { name: 'tone', label: 'Colour', options: toOptions(TONE_CHOICES) },
  { name: 'cut', label: 'Cut', options: toOptions(CUT_CHOICES) },
  { name: 'pattern', label: 'Pattern', options: toOptions(PATTERN_CHOICES) },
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
        {FIELDS.map(field => (
          <label key={field.name} className="grid gap-1.5 text-sm">
            {field.label}
            <Select value={fields[field.name]} onValueChange={value => setField(field.name, value)}>
              <SelectTrigger aria-label={field.label} className="h-11! w-full pointer-fine:h-9!">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>{field.options}</SelectContent>
            </Select>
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
