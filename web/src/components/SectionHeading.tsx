import type { ReactNode } from 'react';

export interface SectionHeadingProps {
  title: ReactNode;
  /** Muted, right after the title. */
  note?: ReactNode;
  /** Buttons at the other end. */
  children?: ReactNode;
}

export const SectionHeading = ({ title, note, children }: SectionHeadingProps) => (
  <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
    <h2 className="flex items-baseline gap-2 text-base font-medium">
      {title}
      {note && <span className="text-sm font-normal text-muted-foreground">{note}</span>}
    </h2>
    {children && <div className="flex items-center gap-2">{children}</div>}
  </div>
);
