// What the sheets of the settings have in common.
import type { ReactNode } from 'react';

interface PartProps {
  children: ReactNode;
}

export const SheetNote = ({ children }: PartProps) => (
  <p className="text-[13px] text-muted-foreground">{children}</p>
);

export const SheetButtons = ({ children }: PartProps) => (
  <div className="flex justify-end gap-2">{children}</div>
);

/** Nothing while there is no problem. */
export function SheetProblem({ text }: { text: string }) {
  if (!text) {
    return null;
  }
  return (
    <p className="text-sm text-destructive" role="alert">
      {text}
    </p>
  );
}
