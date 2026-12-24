import type { ReactNode } from 'react';

export interface ColourSwatchesProps {
  label: string;
  /** The colour that is chosen, as #rrggbb. */
  value?: string;
  colours: [name: string, hex: string][];
  onChange: (hex: string) => void;
  children?: ReactNode;
}

/** Round colours to choose from. One that was measured and is not in the list stands first. */
export function ColourSwatches({ label, value, colours, onChange, children }: ColourSwatchesProps) {
  const isMeasured = value && !colours.some(([, hex]) => hex === value);
  const choices: ColourSwatchesProps['colours'] = isMeasured
    ? [['Measured', value], ...colours]
    : colours;
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {choices.map(([name, hex]) => (
          <button
            type="button"
            key={hex}
            title={name}
            aria-label={name}
            aria-pressed={hex === value}
            onClick={() => onChange(hex)}
            className="size-11 rounded-full border border-foreground/15 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground pointer-fine:size-9"
            style={{ background: hex }}
          />
        ))}
        {children}
      </div>
    </div>
  );
}
