import type { ReactNode } from 'react';

/** Two fields beside each other. */
export const FIELD_GRID = 'grid grid-cols-2 gap-x-3 gap-y-4';

/** A label on the left, a small control on the right. */
export const FormLine = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-11 items-center justify-between gap-4 text-sm">
    <span className="flex items-baseline gap-2">{label}</span>
    {children}
  </div>
);
