import { Field as FieldPrimitive } from '@base-ui/react/field';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn.ts';
import { Switch } from './switch.tsx';

interface FieldProps {
  label: string;
  /** Stands in the control already, so only a screen reader needs it here. */
  unit?: string;
  /** One line under the control, only when the format is not obvious. */
  hint?: ReactNode;
  /** Filled in by a guess: asks the person to check it. */
  isUnsure?: boolean;
  isMissing?: boolean;
  isWrong?: boolean;
  /** What is wrong with it, in words. */
  error?: string | false;
  className?: string;
  /** The control. */
  children: ReactNode;
}

export const Field = ({
  label,
  unit,
  hint,
  isUnsure,
  isMissing,
  isWrong,
  error,
  className,
  children,
}: FieldProps) => (
  <FieldPrimitive.Root
    invalid={!!error || isWrong || isMissing}
    className={cn('grid content-start gap-1.5 text-sm', className)}
  >
    <div className="flex items-baseline justify-between gap-2">
      <FieldPrimitive.Label>
        {label}
        {unit && <span className="sr-only">, {unit}</span>}
      </FieldPrimitive.Label>
      {(isMissing || isUnsure) && (
        <FieldPrimitive.Description
          className={cn('text-xs font-medium', isMissing ? 'text-destructive' : 'text-warn')}
        >
          {isMissing ? 'Required' : 'Check'}
        </FieldPrimitive.Description>
      )}
    </div>
    {children}
    {(error || hint) && (
      <FieldPrimitive.Description
        className={cn('text-[13px]', error ? 'text-destructive' : 'text-muted-foreground')}
      >
        {error || hint}
      </FieldPrimitive.Description>
    )}
  </FieldPrimitive.Root>
);

interface ToggleRowProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  children: ReactNode;
}

/** A line of text with a switch at its end. The whole line can be tapped. */
export const ToggleRow = ({ isOn, onChange, children }: ToggleRowProps) => (
  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-[15px]">
    <span>{children}</span>
    <Switch checked={isOn} onCheckedChange={onChange} />
  </label>
);
