import type { ReactNode } from 'react';
import { Drawing, type DrawingName } from '../Drawing.tsx';

export interface StageMessageProps {
  text: string;
  drawing: DrawingName;
  /** What can be done about it. */
  children?: ReactNode;
}

/** In the place of an outfit, when there is none. */
export const StageMessage = ({ text, drawing, children }: StageMessageProps) => (
  <div className="grid justify-items-center gap-4 pt-4 pb-10 text-center">
    <Drawing name={drawing} />
    <p className="text-base font-medium">{text}</p>
    {children}
  </div>
);
