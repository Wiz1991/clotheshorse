import { Input as InputPrimitive } from '@base-ui/react/input';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn.ts';

/** With a finger the text is large enough that an iPhone does not zoom in on it. */
const FIELD =
  'w-full rounded-md border border-input bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive pointer-fine:text-sm dark:bg-input/30';
const ONE_LINE = 'h-11 pointer-fine:h-9';

/** Inside a `Field` it belongs to its label. */
export const Input = ({ className, ...props }: ComponentProps<'input'>) => (
  <InputPrimitive className={cn(FIELD, ONE_LINE, className)} {...props} />
);

/** Grows with its text. */
export const Textarea = ({ className, ...props }: ComponentProps<'textarea'>) => (
  <InputPrimitive
    render={
      <textarea className={cn(FIELD, 'field-sizing-content min-h-16 py-2', className)} {...props} />
    }
  />
);

/** The list of the system. */
export const NativeSelect = ({ className, ...props }: ComponentProps<'select'>) => (
  <InputPrimitive render={<select className={cn(FIELD, ONE_LINE, className)} {...props} />} />
);
