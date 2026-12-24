import { type ReactNode, useId } from 'react';
import { cn } from '../../../lib/cn.ts';

/** Two fields beside each other. */
export const FIELD_GRID = 'grid grid-cols-2 gap-x-3 gap-y-4';

/** Asks for a look at the field, or says that it has to be filled in. */
export const FieldMark = ({ id, isMissing }: { id?: string; isMissing?: boolean }) => (
  <span id={id} className={cn('text-xs font-medium', isMissing ? 'text-destructive' : 'text-warn')}>
    {isMissing ? 'Required' : 'Check'}
  </span>
);

/** Ties a control to its label and its mark. */
export interface FieldTie {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

export interface FormFieldProps {
  label: string;
  needsCheck?: boolean;
  isMissing?: boolean;
  isWide?: boolean;
  children: (tie: FieldTie) => ReactNode;
}

/** The label is tied by id: a Select inside a <label> would open and close again with one tap. */
export function FormField({ label, needsCheck, isMissing, isWide, children }: FormFieldProps) {
  const id = useId();
  const markId = `${id}m`;
  const hasMark = needsCheck || isMissing;
  const tie: FieldTie = {
    id,
    ...(hasMark && { 'aria-describedby': markId }),
    ...(isMissing && { 'aria-invalid': true }),
  };
  return (
    <div className={cn('grid content-start gap-1.5', isWide && 'col-span-full')}>
      <div className="flex items-baseline gap-2">
        <label htmlFor={id} className="block text-sm">
          {label}
        </label>
        {hasMark && <FieldMark id={markId} isMissing={isMissing} />}
      </div>
      {children(tie)}
    </div>
  );
}

/** A label on the left, a small control on the right. */
export const FormLine = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-11 items-center justify-between gap-4 text-sm">
    <span className="flex items-baseline gap-2">{label}</span>
    {children}
  </div>
);
