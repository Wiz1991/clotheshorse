import type { ReactNode } from 'react';

/** Nothing here: up to four words and one button. */
export const EmptyState = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="grid justify-items-center gap-4 py-20 text-center">
    <h2 className="text-base font-medium">{title}</h2>
    {children}
  </div>
);
