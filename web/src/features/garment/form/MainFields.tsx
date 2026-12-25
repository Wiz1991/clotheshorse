import type { ReactNode } from 'react';
import { useState } from 'react';
import { SLOT_NAMES, slot, TYPES } from '../../../../../shared/logic.ts';
import type { GarmentType, Item, Slot, State } from '../../../../../shared/types.ts';
import { hexOf } from '../../../lib/colour.ts';
import { useApp } from '../../../lib/store.tsx';
import { ChoiceSelect } from './ChoiceSelect.tsx';
import { FIELD_GRID, type FieldTie, FormField } from './FormField.tsx';
import { MaterialField } from './MaterialField.tsx';
import { NumberInput } from './NumberInput.tsx';
import { OptionButton } from './OptionButton.tsx';
import { TextInput } from './TextInput.tsx';
import type { GarmentFormState } from './use-garment-form.ts';

interface SizePickerProps {
  value: string;
  onChange: (size: string) => void;
  sizes: string[];
  /** Goes to the first size, or to the text field when that is open. */
  tie: FieldTie;
}

/** Sizes a shop sells, as the size boxes on a product page. Anything else can still be typed. */
function SizePicker({ value, onChange, sizes, tie }: SizePickerProps) {
  const [isOther, setIsOther] = useState(!!value && !sizes.includes(value));
  const pick = (size: string) => {
    setIsOther(false);
    onChange(size);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {sizes.map((size, index) => (
        <OptionButton
          key={size}
          {...(index === 0 && !isOther ? tie : {})}
          isSquare
          isOn={!isOther && size === value}
          aria-label={`Size ${size}`}
          onClick={() => pick(size)}
        >
          {size}
        </OptionButton>
      ))}
      <OptionButton isSquare isOn={isOther} onClick={() => setIsOther(true)}>
        Other
      </OptionButton>
      {isOther && (
        <TextInput {...tie} className="w-28" maxLength={40} value={value} onChange={onChange} />
      )}
    </div>
  );
}

const PLAIN_GREY = '#8a8d94';

interface ColourInputProps {
  tie: FieldTie;
  colour: string;
  hex: string;
  onChange: (change: Pick<Partial<Item>, 'colour' | 'hex'>) => void;
}

/** The name of a colour, with the colour itself at its end. A name that is known sets the colour too. */
function ColourInput({ tie, colour, hex, onChange }: ColourInputProps) {
  const rename = (name: string) => {
    const known = hexOf(name);
    onChange({ colour: name, ...(known && { hex: known }) });
  };
  return (
    <span className="relative">
      <TextInput
        {...tie}
        className="pr-11"
        value={colour}
        onChange={rename}
        maxLength={60}
        placeholder="Navy"
      />
      <input
        type="color"
        aria-label="Exact colour"
        className="absolute top-0 right-0 size-11 min-h-0 cursor-pointer appearance-none rounded-md border-0 bg-transparent p-3 pointer-fine:size-9 pointer-fine:p-2.5 [&::-moz-color-swatch]:rounded-full [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-foreground/25 [&::-webkit-color-swatch-wrapper]:p-0"
        value={/^#[0-9a-f]{6}$/i.test(hex) ? hex : PLAIN_GREY}
        onChange={event => onChange({ hex: event.target.value })}
      />
    </span>
  );
}

const BRANDS_ID = 'dresser-brands';
const SIZES_ID = 'dresser-sizes';
const MOST_SHOP_SIZES = 20;
const MOST_KNOWN_SIZES = 8;
const SLOT_ORDER: Slot[] = ['top', 'mid', 'outer', 'bottom', 'full', 'shoes', 'extra', 'base'];
const CURRENCIES = ['GBP', 'EUR', 'USD', 'SEK', 'DKK', 'NOK', 'CHF', 'PLN', 'CAD', 'AUD', 'JPY'];

const TYPE_GROUPS = SLOT_ORDER.map((group): [string, [string, string][]] => {
  const types = (Object.keys(TYPES) as GarmentType[]).filter(type => TYPES[type].slot === group);
  return [SLOT_NAMES[group], types.map(type => [type, TYPES[type].label])];
});

const listBrands = (items: Item[]) =>
  [...new Set(items.map(item => item.brand).filter(Boolean))].sort();

/** The sizes this person has for such clothes: from the settings first, then from the wardrobe. */
function listKnownSizes(
  { settings, items }: State,
  type: GarmentType | undefined,
  group: Slot | null,
) {
  const fromSettings = Object.entries(settings.sizes)
    .filter(([name]) => name.toLowerCase() === type || name.toLowerCase() === group)
    .map(([, size]) => size);
  const fromItems = items.filter(item => group && slot(item) === group).map(item => item.size);
  return [...new Set([...fromSettings, ...fromItems].filter(Boolean))].slice(0, MOST_KNOWN_SIZES);
}

const Suggestions = ({ id, words }: { id: string; words: string[] }) => (
  <datalist id={id}>
    {words.map(word => (
      <option key={word} value={word} />
    ))}
  </datalist>
);

interface MainFieldsProps {
  form: GarmentFormState;
  sizes?: string[];
  extra?: ReactNode;
}

/** What a garment cannot do without, and what it cost. */
export function MainFields({ form, sizes, extra }: MainFieldsProps) {
  const { s: state } = useApp();
  const { item, type, change, needsCheck, isMissing } = form;
  const group = type ? slot(item) : null;
  return (
    <>
      <div className={FIELD_GRID}>
        <FormField
          label="Name"
          needsCheck={needsCheck('name')}
          isMissing={isMissing('name')}
          isWide
        >
          {tie => (
            <TextInput
              {...tie}
              value={item.name}
              onChange={name => change({ name })}
              maxLength={120}
              placeholder="Oxford shirt"
            />
          )}
        </FormField>
        <FormField
          label="Type"
          needsCheck={needsCheck('type')}
          isMissing={isMissing('type')}
          isWide={!!sizes?.length}
        >
          {tie => (
            <ChoiceSelect
              {...tie}
              placeholder="Select"
              value={type ?? ''}
              onChange={picked => change({ type: picked as GarmentType })}
              groups={TYPE_GROUPS}
            />
          )}
        </FormField>
        <SizeField form={form} sizes={sizes} group={group} />
        <FormField label="Brand" needsCheck={needsCheck('brand')}>
          {tie => (
            <TextInput
              {...tie}
              value={item.brand}
              onChange={brand => change({ brand })}
              maxLength={60}
              list={BRANDS_ID}
            />
          )}
        </FormField>
        <FormField label="Colour" needsCheck={needsCheck('colour')}>
          {tie => <ColourInput tie={tie} colour={item.colour} hex={item.hex} onChange={change} />}
        </FormField>
        <MaterialField
          value={item.comp}
          onChange={comp => change({ comp })}
          needsCheck={needsCheck('comp')}
        />
        {extra && <div className="col-span-full">{extra}</div>}
        <PriceFields form={form} />
      </div>
      <Suggestions id={BRANDS_ID} words={listBrands(state.items)} />
      <Suggestions id={SIZES_ID} words={listKnownSizes(state, type, group)} />
    </>
  );
}

function getSizeExample(group: Slot | null) {
  if (group === 'shoes') {
    return 'EU 43';
  }
  return group === 'bottom' ? '32/32' : 'M';
}

interface SizeFieldProps {
  form: GarmentFormState;
  sizes?: string[];
  group: Slot | null;
}

function SizeField({ form: { item, change, needsCheck }, sizes, group }: SizeFieldProps) {
  const setSize = (size: string) => change({ size });
  return (
    <FormField label="Size" needsCheck={needsCheck('size')} isWide={!!sizes?.length}>
      {tie =>
        sizes?.length ? (
          <SizePicker
            tie={tie}
            sizes={sizes.slice(0, MOST_SHOP_SIZES)}
            value={item.size}
            onChange={setSize}
          />
        ) : (
          <TextInput
            {...tie}
            value={item.size}
            onChange={setSize}
            maxLength={40}
            list={SIZES_ID}
            autoCapitalize="characters"
            placeholder={getSizeExample(group)}
          />
        )
      }
    </FormField>
  );
}

function PriceFields({ form: { item, change, needsCheck } }: { form: GarmentFormState }) {
  const { s: state } = useApp();
  const own = state.settings.currency;
  const currency = item.currency ?? own;
  const currencies = [...new Set([currency, own, ...CURRENCIES])];
  return (
    <>
      <FormField label="Price" needsCheck={needsCheck('price')}>
        {tie => (
          <NumberInput
            {...tie}
            digits={2}
            value={item.price}
            onChange={price => change({ price, currency })}
            placeholder="39.90"
          />
        )}
      </FormField>
      <FormField label="Currency">
        {tie => (
          <ChoiceSelect
            {...tie}
            value={currency}
            onChange={picked => change({ currency: picked })}
            options={currencies.map(code => [code, code])}
          />
        )}
      </FormField>
    </>
  );
}
