import { useState } from 'react';
import type { FieldTie } from './FormField.tsx';
import { OptionButton } from './OptionButton.tsx';
import { TextInput } from './TextInput.tsx';

export interface SizePickerProps {
  value: string;
  onChange: (size: string) => void;
  sizes: string[];
  /** Goes to the first size, or to the text field when that is open. */
  tie: FieldTie;
}

/** Sizes a shop sells, as the size boxes on a product page. Anything else can still be typed. */
export function SizePicker({ value, onChange, sizes, tie }: SizePickerProps) {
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
