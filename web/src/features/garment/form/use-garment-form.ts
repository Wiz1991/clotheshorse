import { useState } from 'react';
import type { Item, Source } from '../../../../../shared/types.ts';

type SourcedField = keyof Item['src'];

/** The fields that remember where their value came from. */
const SOURCED_FIELDS: SourcedField[] = [
  'name',
  'brand',
  'type',
  'colour',
  'comp',
  'care',
  'size',
  'price',
  'fit',
  'code',
  'look',
  'styles',
];

const isSourced = (field: string): field is SourcedField =>
  SOURCED_FIELDS.includes(field as SourcedField);

/** So that the rules for a whole garment can say something about one that is half filled in. */
const fillGaps = (value: Partial<Item>): Item => ({
  id: '',
  type: 'tee',
  name: '',
  brand: '',
  colour: '',
  hex: '#8a8d94',
  pattern: 'plain',
  texture: 'jersey',
  size: '',
  comp: [],
  tags: [],
  status: 'ready',
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: 0,
  updated: 0,
  ...value,
});

export interface GarmentFormOptions {
  value: Partial<Item>;
  onChange: (change: Partial<Item>) => void;
  /** The fields to have a look at. One stops asking once it has been touched. */
  unsure?: string[];
  /** The fields it cannot be saved without. */
  missing?: string[];
}

/** What every part of the form needs: the garment, a way to change it, and which fields ask for attention. */
export function useGarmentForm({ value, onChange, unsure = [], missing = [] }: GarmentFormOptions) {
  const [touched, setTouched] = useState<string[]>([]);

  /** Changes fields. Those that remember their source now came from the person. */
  const change = (patch: Partial<Item>) => {
    const fields = Object.keys(patch);
    setTouched(earlier => [...new Set([...earlier, ...fields])]);
    const sourced = fields.filter(isSourced);
    if (!sourced.length) {
      onChange(patch);
      return;
    }
    const fromPerson = Object.fromEntries(sourced.map(field => [field, 'you' as Source]));
    onChange({ ...patch, src: { ...value.src, ...fromPerson } });
  };
  return {
    item: fillGaps(value),
    /** Undefined until it is known. `item.type` is then only a stand-in. */
    type: value.type,
    change,
    needsCheck: (field: string) => unsure.includes(field) && !touched.includes(field),
    isMissing: (field: string) => missing.includes(field),
  };
}

export type GarmentFormState = ReturnType<typeof useGarmentForm>;
