import type { ReactNode } from 'react';

/** The title of a part of the page, with something muted at the other end. */
export const PartHeading = ({ title, note }: { title: string; note?: ReactNode }) => (
  <div className="flex min-h-8 items-end justify-between gap-3">
    <h2 className="text-[15px] font-medium">{title}</h2>
    {note && <span className="text-[13px] text-muted-foreground">{note}</span>}
  </div>
);

export interface GarmentSectionProps {
  /** `part-` and what the address says to scroll to it. */
  id?: string;
  title: string;
  children: ReactNode;
}

export const GarmentSection = ({ id, title, children }: GarmentSectionProps) => (
  <section id={id} aria-label={title} className="grid scroll-mt-20 content-start gap-3">
    <PartHeading title={title} />
    {children}
  </section>
);
