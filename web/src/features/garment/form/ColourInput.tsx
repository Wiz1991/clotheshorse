import type { Item } from '../../../../../shared/types.ts';
import { hexOf } from '../../../lib/colour.ts';
import type { FieldTie } from './FormField.tsx';
import { TextInput } from './TextInput.tsx';

const PLAIN_GREY = '#8a8d94';

export interface ColourInputProps {
  tie: FieldTie;
  colour: string;
  hex: string;
  onChange: (change: Pick<Partial<Item>, 'colour' | 'hex'>) => void;
}

/** The name of a colour, with the colour itself at its end. A name that is known sets the colour too. */
export function ColourInput({ tie, colour, hex, onChange }: ColourInputProps) {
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
