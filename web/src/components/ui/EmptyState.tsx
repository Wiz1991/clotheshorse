import type { ReactNode } from 'react';
import { Drawing, type DrawingName } from '../Drawing.tsx';

export interface EmptyStateProps {
  title: string;
  /** Says the same as the title. */
  drawing: DrawingName;
  children?: ReactNode;
}

/** Nothing here: a drawing, up to four words and one button. */
export const EmptyState = ({ title, drawing, children }: EmptyStateProps) => (
  <div className="col-span-full grid justify-items-center gap-4 pt-6 pb-16 text-center">
    <Drawing name={drawing} />
    <h2 className="text-base font-medium">{title}</h2>
    {children}
  </div>
);
