import type { ReactNode } from 'react';

export interface StageMessageProps {
  text: string;
  /** What can be done about it. */
  children?: ReactNode;
}

/** In the place of an outfit, when there is none. */
export const StageMessage = ({ text, children }: StageMessageProps) => (
  <div className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-y py-5">
    <p className="text-sm">{text}</p>
    {children}
  </div>
);
