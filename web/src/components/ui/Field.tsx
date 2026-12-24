import type { ReactNode } from 'react';

export interface FieldProps {
  label: string;
  /** One line under the control, only when the format is not obvious. */
  hint?: ReactNode;
  /** Filled in by a guess: asks the person to check it. */
  isUnsure?: boolean;
  /** The control. The label belongs to it because it stands inside. */
  children: ReactNode;
}

export function Field({ label, hint, isUnsure, children }: FieldProps) {
  return (
    <label className="grid gap-1.5 text-sm">
      {isUnsure ? (
        <span className="flex justify-between gap-2">
          {label}
          <span className="font-normal text-warn">Check</span>
        </span>
      ) : (
        label
      )}
      {children}
      {hint && <span className="text-[13px] font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}
